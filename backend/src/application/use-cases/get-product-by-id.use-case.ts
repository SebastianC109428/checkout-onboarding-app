import { errAsync, okAsync, ResultAsync } from 'neverthrow';
import { Product } from '../../domain/entities/product';
import { DomainError } from '../../domain/errors';
import { ProductRepository } from '../../domain/ports/repositories';

export class GetProductByIdUseCase {
  constructor(private readonly products: ProductRepository) {}

  execute(id: string): ResultAsync<Product, DomainError> {
    return this.products
      .findById(id)
      .andThen((product) =>
        product
          ? okAsync(product)
          : errAsync<Product, DomainError>({ type: 'NOT_FOUND', entity: 'Product', id }),
      );
  }
}
