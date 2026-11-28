import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ResultAsync } from 'neverthrow';
import { Repository } from 'typeorm';
import { Delivery } from '../../../domain/entities/delivery';
import { DomainError } from '../../../domain/errors';
import { DeliveryRepository } from '../../../domain/ports/repositories';
import { DeliveryOrmEntity } from '../entities/delivery.orm-entity';
import { toPersistenceError } from '../persistence-error';

export const toDelivery = (row: DeliveryOrmEntity): Delivery => ({
  id: row.id,
  transactionId: row.transactionId,
  customerId: row.customerId,
  address: row.address,
  city: row.city,
  region: row.region,
  postalCode: row.postalCode,
  status: row.status,
  createdAt: row.createdAt,
});

@Injectable()
export class TypeOrmDeliveryRepository implements DeliveryRepository {
  constructor(
    @InjectRepository(DeliveryOrmEntity)
    private readonly repo: Repository<DeliveryOrmEntity>,
  ) {}

  create(data: Omit<Delivery, 'id' | 'createdAt'>): ResultAsync<Delivery, DomainError> {
    return ResultAsync.fromPromise(
      this.repo.save(this.repo.create(data)),
      toPersistenceError,
    ).map(toDelivery);
  }

  findById(id: string): ResultAsync<Delivery | null, DomainError> {
    return ResultAsync.fromPromise(this.repo.findOneBy({ id }), toPersistenceError).map(
      (row) => (row ? toDelivery(row) : null),
    );
  }

  findByTransactionId(transactionId: string): ResultAsync<Delivery | null, DomainError> {
    return ResultAsync.fromPromise(
      this.repo.findOneBy({ transactionId }),
      toPersistenceError,
    ).map((row) => (row ? toDelivery(row) : null));
  }

  update(id: string, changes: Partial<Delivery>): ResultAsync<Delivery, DomainError> {
    return ResultAsync.fromPromise(
      (async () => {
        const row = await this.repo.findOneByOrFail({ id });
        this.repo.merge(row, changes);
        return this.repo.save(row);
      })(),
      toPersistenceError,
    ).map(toDelivery);
  }
}
