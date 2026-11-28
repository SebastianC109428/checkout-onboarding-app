import { ResultAsync } from 'neverthrow';
import { Product } from '../../domain/entities/product';
import { DomainError } from '../../domain/errors';
import { ProductRepository } from '../../domain/ports/repositories';

export class GetProductsUseCase {
  constructor(private readonly products: ProductRepository) {}

  execute(): ResultAsync<Product[], DomainError> {
    return this.products.findAll();
  }
}
