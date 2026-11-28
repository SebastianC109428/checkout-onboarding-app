import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ResultAsync } from 'neverthrow';
import { Repository } from 'typeorm';
import { Customer } from '../../../domain/entities/customer';
import { DomainError } from '../../../domain/errors';
import { CustomerRepository } from '../../../domain/ports/repositories';
import { CustomerOrmEntity } from '../entities/customer.orm-entity';
import { toPersistenceError } from '../persistence-error';

export const toCustomer = (row: CustomerOrmEntity): Customer => ({
  id: row.id,
  fullName: row.fullName,
  email: row.email,
  phone: row.phone,
  createdAt: row.createdAt,
});

@Injectable()
export class TypeOrmCustomerRepository implements CustomerRepository {
  constructor(
    @InjectRepository(CustomerOrmEntity)
    private readonly repo: Repository<CustomerOrmEntity>,
  ) {}

  findById(id: string): ResultAsync<Customer | null, DomainError> {
    return ResultAsync.fromPromise(this.repo.findOneBy({ id }), toPersistenceError).map(
      (row) => (row ? toCustomer(row) : null),
    );
  }

  /** Un mismo email = un mismo cliente; si ya existe se actualizan nombre y teléfono. */
  upsertByEmail(data: Omit<Customer, 'id' | 'createdAt'>): ResultAsync<Customer, DomainError> {
    const email = data.email.trim().toLowerCase();
    return ResultAsync.fromPromise(
      (async () => {
        await this.repo.upsert({ ...data, email }, ['email']);
        return this.repo.findOneByOrFail({ email });
      })(),
      toPersistenceError,
    ).map(toCustomer);
  }
}
