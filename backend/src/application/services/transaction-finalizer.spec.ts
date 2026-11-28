import { errAsync, okAsync } from 'neverthrow';
import { TransactionFinalizer } from './transaction-finalizer';
import { TransactionStatus } from '../../domain/entities/transaction';
import { DeliveryStatus } from '../../domain/entities/delivery';
import {
  aDelivery,
  aTransaction,
  mockDeliveryRepo,
  mockProductRepo,
  mockTransactionRepo,
} from '../../test-utils/fixtures';

describe('TransactionFinalizer', () => {
  let products: ReturnType<typeof mockProductRepo>;
  let transactions: ReturnType<typeof mockTransactionRepo>;
  let deliveries: ReturnType<typeof mockDeliveryRepo>;
  let finalizer: TransactionFinalizer;
  const tx = aTransaction();
  const delivery = aDelivery();

  beforeEach(() => {
    products = mockProductRepo();
    transactions = mockTransactionRepo();
    deliveries = mockDeliveryRepo();
    finalizer = new TransactionFinalizer(products, transactions, deliveries);
    deliveries.findByTransactionId.mockReturnValue(okAsync(delivery));
    deliveries.update.mockImplementation((_id: string, changes: object) =>
      okAsync({ ...delivery, ...changes }),
    );
  });

  describe('when the payment is APPROVED', () => {
    it('decrements stock and assigns the delivery', async () => {
      const approved = aTransaction({ status: TransactionStatus.APPROVED, gatewayTransactionId: 'gw' });
      transactions.transitionFromPending.mockReturnValue(okAsync(true));
      transactions.findById.mockReturnValue(okAsync(approved));
      products.decrementStock.mockReturnValue(okAsync(true));

      const result = await finalizer.apply(tx, TransactionStatus.APPROVED, 'gw');

      expect(result._unsafeUnwrap().transaction).toEqual(approved);
      expect(transactions.transitionFromPending).toHaveBeenCalledWith(tx.id, {
        status: TransactionStatus.APPROVED,
        gatewayTransactionId: 'gw',
      });
      expect(products.decrementStock).toHaveBeenCalledWith(tx.productId, tx.quantity);
      expect(deliveries.update).toHaveBeenCalledWith(delivery.id, {
        status: DeliveryStatus.ASSIGNED,
      });
    });

    it('cancels the delivery when stock ran out in the meantime', async () => {
      transactions.transitionFromPending.mockReturnValue(okAsync(true));
      transactions.findById.mockReturnValue(okAsync(tx));
      products.decrementStock.mockReturnValue(okAsync(false));

      await finalizer.apply(tx, TransactionStatus.APPROVED, 'gw');

      expect(deliveries.update).toHaveBeenCalledWith(delivery.id, {
        status: DeliveryStatus.CANCELLED,
      });
    });

    it('does not apply side effects twice when another request already finalized it', async () => {
      transactions.transitionFromPending.mockReturnValue(okAsync(false));
      transactions.findById.mockReturnValue(okAsync(tx));

      await finalizer.apply(tx, TransactionStatus.APPROVED, 'gw');

      expect(products.decrementStock).not.toHaveBeenCalled();
      expect(deliveries.update).not.toHaveBeenCalled();
    });
  });

  it.each([TransactionStatus.DECLINED, TransactionStatus.VOIDED, TransactionStatus.ERROR])(
    'on %s cancels the delivery and keeps the stock',
    async (status) => {
      transactions.transitionFromPending.mockReturnValue(okAsync(true));
      transactions.findById.mockReturnValue(okAsync(tx));

      await finalizer.apply(tx, status, null);

      expect(transactions.transitionFromPending).toHaveBeenCalledWith(tx.id, { status });
      expect(products.decrementStock).not.toHaveBeenCalled();
      expect(deliveries.update).toHaveBeenCalledWith(delivery.id, {
        status: DeliveryStatus.CANCELLED,
      });
    },
  );

  it('skips the delivery update when the transaction has no delivery', async () => {
    deliveries.findByTransactionId.mockReturnValue(okAsync(null));
    transactions.transitionFromPending.mockReturnValue(okAsync(true));
    transactions.findById.mockReturnValue(okAsync(tx));

    const result = await finalizer.apply(tx, TransactionStatus.DECLINED, null);

    expect(result._unsafeUnwrap().delivery).toBeNull();
    expect(deliveries.update).not.toHaveBeenCalled();
  });

  it('returns NOT_FOUND if the transaction disappears', async () => {
    transactions.transitionFromPending.mockReturnValue(okAsync(false));
    transactions.findById.mockReturnValue(okAsync(null));

    const result = await finalizer.apply(tx, TransactionStatus.DECLINED, null);

    expect(result._unsafeUnwrapErr().type).toBe('NOT_FOUND');
  });

  describe('when the payment is still PENDING', () => {
    it('stores the gateway id when it is new', async () => {
      const updated = aTransaction({ gatewayTransactionId: 'gw' });
      transactions.update.mockReturnValue(okAsync(updated));

      const result = await finalizer.apply(tx, TransactionStatus.PENDING, 'gw');

      expect(transactions.update).toHaveBeenCalledWith(tx.id, { gatewayTransactionId: 'gw' });
      expect(result._unsafeUnwrap()).toEqual({ transaction: updated, delivery });
      expect(transactions.transitionFromPending).not.toHaveBeenCalled();
    });

    it('does not write when the gateway id is unchanged', async () => {
      const withId = aTransaction({ gatewayTransactionId: 'gw' });
      await finalizer.apply(withId, TransactionStatus.PENDING, 'gw');
      expect(transactions.update).not.toHaveBeenCalled();
    });
  });

  it('propagates persistence errors', async () => {
    transactions.transitionFromPending.mockReturnValue(
      errAsync({ type: 'PERSISTENCE_ERROR', message: 'x' }),
    );
    const result = await finalizer.apply(tx, TransactionStatus.APPROVED, 'gw');
    expect(result._unsafeUnwrapErr().type).toBe('PERSISTENCE_ERROR');
  });
});
