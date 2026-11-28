import { errAsync, okAsync } from 'neverthrow';
import {
  CreateTransactionInput,
  CreateTransactionUseCase,
} from './create-transaction.use-case';
import { TransactionFinalizer } from '../services/transaction-finalizer';
import { TransactionStatus } from '../../domain/entities/transaction';
import { DeliveryStatus } from '../../domain/entities/delivery';
import {
  aCustomer,
  aDelivery,
  aProduct,
  aTransaction,
  mockCustomerRepo,
  mockDeliveryRepo,
  mockGateway,
  mockProductRepo,
  mockTransactionRepo,
} from '../../test-utils/fixtures';

const input = (overrides: Partial<CreateTransactionInput> = {}): CreateTransactionInput => ({
  productId: aProduct().id,
  quantity: 2,
  customer: { fullName: 'Ana Pérez', email: 'ana@mail.com', phone: '3001234567' },
  delivery: { address: 'Calle 1 # 2-3', city: 'Bogotá', region: 'Cundinamarca', postalCode: '110111' },
  payment: {
    cardToken: 'tok_test_1',
    acceptanceToken: 'acc',
    acceptPersonalAuth: 'auth',
    installments: 1,
  },
  customerIp: '1.2.3.4',
  ...overrides,
});

describe('CreateTransactionUseCase', () => {
  let products: ReturnType<typeof mockProductRepo>;
  let customers: ReturnType<typeof mockCustomerRepo>;
  let transactions: ReturnType<typeof mockTransactionRepo>;
  let deliveries: ReturnType<typeof mockDeliveryRepo>;
  let gateway: ReturnType<typeof mockGateway>;
  let finalizer: { apply: jest.Mock; withDelivery: jest.Mock };
  let useCase: CreateTransactionUseCase;

  const product = aProduct({ priceInCents: 10_000, stock: 5 });
  const customer = aCustomer();
  const tx = aTransaction();
  const delivery = aDelivery();

  beforeEach(() => {
    products = mockProductRepo();
    customers = mockCustomerRepo();
    transactions = mockTransactionRepo();
    deliveries = mockDeliveryRepo();
    gateway = mockGateway();
    finalizer = {
      apply: jest.fn((t, status) => okAsync({ transaction: { ...t, status }, delivery })),
      withDelivery: jest.fn((t) => okAsync({ transaction: t, delivery })),
    };
    useCase = new CreateTransactionUseCase({
      products,
      customers,
      transactions,
      deliveries,
      gateway,
      finalizer: finalizer as unknown as TransactionFinalizer,
      fees: { baseFeeInCents: 1_000, deliveryFeeInCents: 2_000 },
      generateReference: () => 'generated-ref',
    });

    products.findById.mockReturnValue(okAsync(product));
    customers.upsertByEmail.mockReturnValue(okAsync(customer));
    transactions.create.mockImplementation((data: object) => okAsync({ ...tx, ...data }));
    deliveries.create.mockReturnValue(okAsync(delivery));
    gateway.charge.mockReturnValue(
      okAsync({ gatewayTransactionId: 'gw-1', status: TransactionStatus.APPROVED }),
    );
  });

  it('runs the happy path and returns the finalized transaction', async () => {
    const result = await useCase.execute(input());

    expect(result.isOk()).toBe(true);
    expect(transactions.create).toHaveBeenCalledWith({
      reference: 'generated-ref',
      productId: product.id,
      customerId: customer.id,
      quantity: 2,
      productAmountInCents: 20_000,
      baseFeeInCents: 1_000,
      deliveryFeeInCents: 2_000,
      totalAmountInCents: 23_000,
      currency: 'COP',
      status: TransactionStatus.PENDING,
      gatewayTransactionId: null,
    });
    expect(deliveries.create).toHaveBeenCalledWith(
      expect.objectContaining({
        customerId: customer.id,
        city: 'Bogotá',
        status: DeliveryStatus.PENDING,
      }),
    );
    expect(gateway.charge).toHaveBeenCalledWith({
      reference: 'generated-ref',
      amountInCents: 23_000,
      currency: 'COP',
      customerEmail: customer.email,
      cardToken: 'tok_test_1',
      acceptanceToken: 'acc',
      acceptPersonalAuth: 'auth',
      installments: 1,
      customerIp: '1.2.3.4',
    });
    expect(finalizer.apply).toHaveBeenCalledWith(
      expect.objectContaining({ reference: 'generated-ref' }),
      TransactionStatus.APPROVED,
      'gw-1',
    );
  });

  it('uses the idempotency key as reference', async () => {
    transactions.findByReference.mockReturnValue(okAsync(null));
    await useCase.execute(input({ idempotencyKey: 'key-1' }));
    expect(transactions.create).toHaveBeenCalledWith(expect.objectContaining({ reference: 'key-1' }));
  });

  it('returns the existing transaction when the idempotency key was already used', async () => {
    transactions.findByReference.mockReturnValue(okAsync(tx));
    const result = await useCase.execute(input({ idempotencyKey: 'key-1' }));
    expect(result._unsafeUnwrap().transaction).toEqual(tx);
    expect(gateway.charge).not.toHaveBeenCalled();
    expect(transactions.create).not.toHaveBeenCalled();
  });

  it.each([0, 6, 1.5])('rejects quantity %p', async (quantity) => {
    const result = await useCase.execute(input({ quantity }));
    expect(result._unsafeUnwrapErr().type).toBe('VALIDATION_ERROR');
    expect(products.findById).not.toHaveBeenCalled();
  });

  it('returns NOT_FOUND when the product does not exist', async () => {
    products.findById.mockReturnValue(okAsync(null));
    const result = await useCase.execute(input());
    expect(result._unsafeUnwrapErr()).toEqual({
      type: 'NOT_FOUND',
      entity: 'Product',
      id: product.id,
    });
  });

  it('returns INSUFFICIENT_STOCK without charging', async () => {
    products.findById.mockReturnValue(okAsync(aProduct({ stock: 1 })));
    const result = await useCase.execute(input({ quantity: 2 }));
    expect(result._unsafeUnwrapErr()).toEqual({
      type: 'INSUFFICIENT_STOCK',
      productId: product.id,
      available: 1,
    });
    expect(customers.upsertByEmail).not.toHaveBeenCalled();
    expect(gateway.charge).not.toHaveBeenCalled();
  });

  it('marks the transaction as ERROR when the gateway fails', async () => {
    gateway.charge.mockReturnValue(errAsync({ type: 'PAYMENT_GATEWAY_ERROR', message: '422' }));
    const result = await useCase.execute(input());
    expect(result._unsafeUnwrap().transaction.status).toBe(TransactionStatus.ERROR);
    expect(finalizer.apply).toHaveBeenCalledWith(
      expect.anything(),
      TransactionStatus.ERROR,
      null,
    );
  });

  it('propagates non-gateway errors raised after charging', async () => {
    finalizer.apply.mockReturnValue(errAsync({ type: 'PERSISTENCE_ERROR', message: 'db' }));
    const result = await useCase.execute(input());
    expect(result._unsafeUnwrapErr().type).toBe('PERSISTENCE_ERROR');
  });

  it('stops when saving the customer fails', async () => {
    customers.upsertByEmail.mockReturnValue(errAsync({ type: 'PERSISTENCE_ERROR', message: 'db' }));
    const result = await useCase.execute(input());
    expect(result._unsafeUnwrapErr().type).toBe('PERSISTENCE_ERROR');
    expect(transactions.create).not.toHaveBeenCalled();
  });

  it('generates a UUID reference by default', async () => {
    const defaultRef = new CreateTransactionUseCase({
      products,
      customers,
      transactions,
      deliveries,
      gateway,
      finalizer: finalizer as unknown as TransactionFinalizer,
      fees: { baseFeeInCents: 0, deliveryFeeInCents: 0 },
    });
    await defaultRef.execute(input());
    const { reference } = transactions.create.mock.calls[0][0] as { reference: string };
    expect(reference).toMatch(/^[0-9a-f-]{36}$/);
  });
});
