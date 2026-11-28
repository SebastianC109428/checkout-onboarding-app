import { errAsync, okAsync, ResultAsync } from 'neverthrow';
import { Customer } from '../../domain/entities/customer';
import { DomainError } from '../../domain/errors';
import { CustomerRepository } from '../../domain/ports/repositories';

export class GetCustomerUseCase {
  constructor(private readonly customers: CustomerRepository) {}

  execute(id: string): ResultAsync<Customer, DomainError> {
    return this.customers
      .findById(id)
      .andThen((c) =>
        c
          ? okAsync<Customer, DomainError>(c)
          : errAsync<Customer, DomainError>({ type: 'NOT_FOUND', entity: 'Customer', id }),
      );
  }
}
