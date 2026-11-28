import { errAsync, okAsync } from 'neverthrow';
import { GetTransactionUseCase } from './get-transaction.use-case';
import { TransactionFinalizer } from '../services/transaction-finalizer';
import { TransactionStatus } from '../../domain/entities/transaction';
import { aDelivery, aTransaction, mockGateway, mockTransactionRepo } from '../../test-utils/fixtures';

describe('GetTransactionUseCase', () => {
  let transactions: ReturnType<typeof mockTransactionRepo>;
  let gateway: ReturnType<typeof mockGateway>;
  let finalizer: { apply: jest.Mock; withDelivery: jest.Mock };
  let useCase: GetTransactionUseCase;
  const delivery = aDelivery();

  beforeEach(() => {
    transactions = mockTransactionRepo();
    gateway = mockGateway();
    finalizer = {
      apply: jest.fn((t, status) => okAsync({ transaction: { ...t, status }, delivery })),
      withDelivery: jest.fn((t) => okAsync({ transaction: t, delivery })),
    };
    useCase = new GetTransactionUseCase(
      transactions,
      gateway,
      finalizer as unknown as TransactionFinalizer,
    );
  });

  it('returns NOT_FOUND when the transaction does not exist', async () => {
    transactions.findById.mockReturnValue(okAsync(null));
    const result = await useCase.execute('x');
    expect(result._unsafeUnwrapErr()).toEqual({ type: 'NOT_FOUND', entity: 'Transaction', id: 'x' });
  });

  it('returns final transactions without calling the gateway', async () => {
    const tx = aTransaction({ status: TransactionStatus.APPROVED, gatewayTransactionId: 'gw' });
    transactions.findById.mockReturnValue(okAsync(tx));
    const result = await useCase.execute(tx.id);
    expect(result._unsafeUnwrap().transaction).toEqual(tx);
    expect(gateway.getStatus).not.toHaveBeenCalled();
  });

  it('does not call the gateway for PENDING transactions without gateway id', async () => {
    transactions.findById.mockReturnValue(okAsync(aTransaction()));
    await useCase.execute('t');
    expect(gateway.getStatus).not.toHaveBeenCalled();
  });

  it('syncs PENDING transactions with the gateway', async () => {
    const tx = aTransaction({ gatewayTransactionId: 'gw' });
    transactions.findById.mockReturnValue(okAsync(tx));
    gateway.getStatus.mockReturnValue(
      okAsync({ gatewayTransactionId: 'gw', status: TransactionStatus.DECLINED }),
    );
    const result = await useCase.execute(tx.id);
    expect(gateway.getStatus).toHaveBeenCalledWith('gw');
    expect(result._unsafeUnwrap().transaction.status).toBe(TransactionStatus.DECLINED);
  });

  it('returns the current state when the gateway is unavailable', async () => {
    const tx = aTransaction({ gatewayTransactionId: 'gw' });
    transactions.findById.mockReturnValue(okAsync(tx));
    gateway.getStatus.mockReturnValue(errAsync({ type: 'PAYMENT_GATEWAY_ERROR', message: 'timeout' }));
    const result = await useCase.execute(tx.id);
    expect(result._unsafeUnwrap().transaction.status).toBe(TransactionStatus.PENDING);
  });

  it('propagates other errors raised while syncing', async () => {
    const tx = aTransaction({ gatewayTransactionId: 'gw' });
    transactions.findById.mockReturnValue(okAsync(tx));
    gateway.getStatus.mockReturnValue(
      okAsync({ gatewayTransactionId: 'gw', status: TransactionStatus.APPROVED }),
    );
    finalizer.apply.mockReturnValue(errAsync({ type: 'PERSISTENCE_ERROR', message: 'db' }));
    const result = await useCase.execute(tx.id);
    expect(result._unsafeUnwrapErr().type).toBe('PERSISTENCE_ERROR');
  });
});
