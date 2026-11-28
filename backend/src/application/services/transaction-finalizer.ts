import { errAsync, okAsync, ResultAsync } from 'neverthrow';
import { DeliveryStatus } from '../../domain/entities/delivery';
import { Transaction, TransactionStatus } from '../../domain/entities/transaction';
import { DomainError } from '../../domain/errors';
import {
  DeliveryRepository,
  ProductRepository,
  TransactionRepository,
} from '../../domain/ports/repositories';
import { TransactionDetails } from '../transaction-details';

/**
 * Aplica el resultado del pago a una transacción:
 * - APPROVED: resta stock y asigna la entrega.
 * - DECLINED / VOIDED / ERROR: cancela la entrega (el stock no se toca).
 * - PENDING: solo guarda el id de la pasarela.
 */
export class TransactionFinalizer {
  constructor(
    private readonly products: ProductRepository,
    private readonly transactions: TransactionRepository,
    private readonly deliveries: DeliveryRepository,
  ) {}

  apply(
    transaction: Transaction,
    status: TransactionStatus,
    gatewayTransactionId: string | null,
  ): ResultAsync<TransactionDetails, DomainError> {
    if (status === TransactionStatus.PENDING) {
      const saved =
        gatewayTransactionId && gatewayTransactionId !== transaction.gatewayTransactionId
          ? this.transactions.update(transaction.id, { gatewayTransactionId })
          : okAsync<Transaction, DomainError>(transaction);
      return saved.andThen((t) => this.withDelivery(t));
    }

    return this.transactions
      .transitionFromPending(transaction.id, {
        status,
        ...(gatewayTransactionId ? { gatewayTransactionId } : {}),
      })
      .andThen((changed) =>
        changed ? this.applySideEffects(transaction, status) : okAsync<void, DomainError>(undefined),
      )
      .andThen(() => this.transactions.findById(transaction.id))
      .andThen((t) =>
        t
          ? this.withDelivery(t)
          : errAsync<TransactionDetails, DomainError>({
              type: 'NOT_FOUND',
              entity: 'Transaction',
              id: transaction.id,
            }),
      );
  }

  withDelivery(transaction: Transaction): ResultAsync<TransactionDetails, DomainError> {
    return this.deliveries
      .findByTransactionId(transaction.id)
      .map((delivery) => ({ transaction, delivery }));
  }

  private applySideEffects(
    transaction: Transaction,
    status: TransactionStatus,
  ): ResultAsync<void, DomainError> {
    const deliveryStatus: ResultAsync<DeliveryStatus, DomainError> =
      status === TransactionStatus.APPROVED
        ? this.products
            .decrementStock(transaction.productId, transaction.quantity)
            // Si otra compra se llevó las últimas unidades, la entrega no se puede asignar.
            .map((ok) => (ok ? DeliveryStatus.ASSIGNED : DeliveryStatus.CANCELLED))
        : okAsync(DeliveryStatus.CANCELLED);

    return deliveryStatus.andThen((newStatus) =>
      this.deliveries
        .findByTransactionId(transaction.id)
        .andThen((delivery) =>
          delivery
            ? this.deliveries.update(delivery.id, { status: newStatus }).map(() => undefined)
            : okAsync<void, DomainError>(undefined),
        ),
    );
  }
}
