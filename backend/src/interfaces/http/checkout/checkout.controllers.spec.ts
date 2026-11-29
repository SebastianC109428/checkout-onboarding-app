import { BadRequestException, NotFoundException } from '@nestjs/common';
import { errAsync, okAsync } from 'neverthrow';
import { normalizeIp, TransactionsController } from './transactions.controller';
import { CustomersController } from './customers.controller';
import { DeliveriesController } from './deliveries.controller';
import { FeesController } from './fees.controller';
import { CreateTransactionUseCase } from '../../../application/use-cases/create-transaction.use-case';
import { GetTransactionUseCase } from '../../../application/use-cases/get-transaction.use-case';
import { GetCustomerUseCase } from '../../../application/use-cases/get-customer.use-case';
import { GetDeliveryUseCase } from '../../../application/use-cases/get-delivery.use-case';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { aCustomer, aDelivery, aTransaction } from '../../../test-utils/fixtures';

const payload = {
  productId: aTransaction().productId,
  quantity: 1,
  customer: { fullName: 'Ana', email: 'ana@mail.com', phone: '3001234567' },
  delivery: { address: 'Calle 1', city: 'Bogotá', region: 'Cund', postalCode: '110111' },
  payment: { cardToken: 'tok', acceptanceToken: 'a', acceptPersonalAuth: 'b', installments: 1 },
};
const dto = payload as CreateTransactionDto;

describe('TransactionsController', () => {
  const create = { execute: jest.fn() };
  const get = { execute: jest.fn() };
  const controller = new TransactionsController(
    create as unknown as CreateTransactionUseCase,
    get as unknown as GetTransactionUseCase,
  );

  beforeEach(() => jest.clearAllMocks());

  it('POST creates the transaction with the client IP and idempotency key', async () => {
    create.execute.mockReturnValue(
      okAsync({ transaction: aTransaction(), delivery: aDelivery() }),
    );
    const key = '9b2f8a1e-3c4d-4e5f-8a6b-7c8d9e0f1a2b';
    const response = await controller.create(dto, '::ffff:10.0.0.1', key);

    expect(create.execute).toHaveBeenCalledWith({
      ...payload,
      customerIp: '10.0.0.1',
      idempotencyKey: key,
    });
    expect(response.id).toBe(aTransaction().id);
    expect(response.delivery?.id).toBe(aDelivery().id);
  });

  it('POST rejects an invalid idempotency key', async () => {
    await expect(controller.create(dto, '1.1.1.1', 'not-a-uuid')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(create.execute).not.toHaveBeenCalled();
  });

  it('GET returns the transaction (delivery may be null)', async () => {
    get.execute.mockReturnValue(okAsync({ transaction: aTransaction(), delivery: null }));
    const response = await controller.findOne(aTransaction().id);
    expect(response.status).toBe('PENDING');
    expect(response.delivery).toBeNull();
  });

  it('GET maps NOT_FOUND to 404', async () => {
    get.execute.mockReturnValue(errAsync({ type: 'NOT_FOUND', entity: 'Transaction', id: 'x' }));
    await expect(controller.findOne('x')).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('normalizeIp', () => {
  it('strips the IPv4-mapped prefix and handles undefined', () => {
    expect(normalizeIp('::ffff:1.2.3.4')).toBe('1.2.3.4');
    expect(normalizeIp('::1')).toBe('::1');
    expect(normalizeIp(undefined)).toBeUndefined();
  });
});

describe('CustomersController', () => {
  it('GET returns the customer', async () => {
    const useCase = { execute: jest.fn().mockReturnValue(okAsync(aCustomer())) };
    const controller = new CustomersController(useCase as unknown as GetCustomerUseCase);
    expect((await controller.findOne(aCustomer().id)).email).toBe(aCustomer().email);
  });
});

describe('DeliveriesController', () => {
  it('GET returns the delivery', async () => {
    const useCase = { execute: jest.fn().mockReturnValue(okAsync(aDelivery())) };
    const controller = new DeliveriesController(useCase as unknown as GetDeliveryUseCase);
    expect((await controller.findOne(aDelivery().id)).status).toBe('PENDING');
  });
});

describe('FeesController', () => {
  it('GET returns the configured fees in COP', () => {
    const controller = new FeesController({ baseFeeInCents: 300_000, deliveryFeeInCents: 1_000_000 });
    expect(controller.getFees()).toEqual({
      baseFeeInCents: 300_000,
      deliveryFeeInCents: 1_000_000,
      currency: 'COP',
    });
  });
});
