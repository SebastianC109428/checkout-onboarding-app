import { errAsync, okAsync, ResultAsync } from 'neverthrow';
import { Delivery } from '../../domain/entities/delivery';
import { DomainError } from '../../domain/errors';
import { DeliveryRepository } from '../../domain/ports/repositories';

export class GetDeliveryUseCase {
  constructor(private readonly deliveries: DeliveryRepository) {}

  execute(id: string): ResultAsync<Delivery, DomainError> {
    return this.deliveries
      .findById(id)
      .andThen((d) =>
        d
          ? okAsync<Delivery, DomainError>(d)
          : errAsync<Delivery, DomainError>({ type: 'NOT_FOUND', entity: 'Delivery', id }),
      );
  }
}
