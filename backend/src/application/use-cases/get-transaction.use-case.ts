import { errAsync, okAsync, ResultAsync } from 'neverthrow';
import { Transaction, TransactionStatus } from '../../domain/entities/transaction';
import { DomainError } from '../../domain/errors';
import { PaymentGatewayPort } from '../../domain/ports/payment-gateway.port';
import { TransactionRepository } from '../../domain/ports/repositories';
import { TransactionFinalizer } from '../services/transaction-finalizer';
import { TransactionDetails } from '../transaction-details';

/**
 * Devuelve la transacción. Si sigue PENDING, consulta la pasarela y aplica el
 * resultado. Si la pasarela no responde, devuelve el estado actual (el
 * frontend volverá a consultar).
 */
export class GetTransactionUseCase {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly gateway: PaymentGatewayPort,
    private readonly finalizer: TransactionFinalizer,
  ) {}

  execute(id: string): ResultAsync<TransactionDetails, DomainError> {
    return this.transactions
      .findById(id)
      .andThen((t) =>
        t
          ? okAsync<Transaction, DomainError>(t)
          : errAsync<Transaction, DomainError>({ type: 'NOT_FOUND', entity: 'Transaction', id }),
      )
      .andThen((t) => (this.needsSync(t) ? this.sync(t) : this.finalizer.withDelivery(t)));
  }

  private needsSync(t: Transaction): t is Transaction & { gatewayTransactionId: string } {
    return t.status === TransactionStatus.PENDING && !!t.gatewayTransactionId;
  }

  private sync(
    t: Transaction & { gatewayTransactionId: string },
  ): ResultAsync<TransactionDetails, DomainError> {
    return this.gateway
      .getStatus(t.gatewayTransactionId)
      .andThen((result) => this.finalizer.apply(t, result.status, result.gatewayTransactionId))
      .orElse((error) =>
        error.type === 'PAYMENT_GATEWAY_ERROR'
          ? this.finalizer.withDelivery(t)
          : errAsync<TransactionDetails, DomainError>(error),
      );
  }
}
