import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ResultAsync } from 'neverthrow';
import { Repository } from 'typeorm';
import { Transaction, TransactionStatus } from '../../../domain/entities/transaction';
import { DomainError } from '../../../domain/errors';
import { StatusTransition, TransactionRepository } from '../../../domain/ports/repositories';
import { TransactionOrmEntity } from '../entities/transaction.orm-entity';
import { toPersistenceError } from '../persistence-error';

export const toTransaction = (row: TransactionOrmEntity): Transaction => ({
  id: row.id,
  reference: row.reference,
  productId: row.productId,
  customerId: row.customerId,
  quantity: row.quantity,
  productAmountInCents: row.productAmountInCents,
  baseFeeInCents: row.baseFeeInCents,
  deliveryFeeInCents: row.deliveryFeeInCents,
  totalAmountInCents: row.totalAmountInCents,
  currency: row.currency,
  status: row.status,
  gatewayTransactionId: row.gatewayTransactionId,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

@Injectable()
export class TypeOrmTransactionRepository implements TransactionRepository {
  constructor(
    @InjectRepository(TransactionOrmEntity)
    private readonly repo: Repository<TransactionOrmEntity>,
  ) {}

  create(
    data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>,
  ): ResultAsync<Transaction, DomainError> {
    return ResultAsync.fromPromise(
      this.repo.save(this.repo.create(data)),
      toPersistenceError,
    ).map(toTransaction);
  }

  findById(id: string): ResultAsync<Transaction | null, DomainError> {
    return ResultAsync.fromPromise(this.repo.findOneBy({ id }), toPersistenceError).map(
      (row) => (row ? toTransaction(row) : null),
    );
  }

  findByReference(reference: string): ResultAsync<Transaction | null, DomainError> {
    return ResultAsync.fromPromise(
      this.repo.findOneBy({ reference }),
      toPersistenceError,
    ).map((row) => (row ? toTransaction(row) : null));
  }

  transitionFromPending(
    id: string,
    transition: StatusTransition,
  ): ResultAsync<boolean, DomainError> {
    return ResultAsync.fromPromise(
      this.repo
        .createQueryBuilder()
        .update(TransactionOrmEntity)
        .set({ ...transition })
        .where('id = :id AND status = :pending', { id, pending: TransactionStatus.PENDING })
        .execute(),
      toPersistenceError,
    ).map((result) => (result.affected ?? 0) > 0);
  }

  update(id: string, changes: Partial<Transaction>): ResultAsync<Transaction, DomainError> {
    return ResultAsync.fromPromise(
      (async () => {
        const row = await this.repo.findOneByOrFail({ id });
        this.repo.merge(row, changes);
        return this.repo.save(row);
      })(),
      toPersistenceError,
    ).map(toTransaction);
  }
}
