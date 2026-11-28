import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ResultAsync } from 'neverthrow';
import { Repository } from 'typeorm';
import { Product } from '../../../domain/entities/product';
import { DomainError } from '../../../domain/errors';
import { ProductRepository } from '../../../domain/ports/repositories';
import { ProductOrmEntity } from '../entities/product.orm-entity';
import { toPersistenceError } from '../persistence-error';

export const toProduct = (row: ProductOrmEntity): Product => ({
  id: row.id,
  name: row.name,
  description: row.description,
  imageUrl: row.imageUrl,
  priceInCents: row.priceInCents,
  stock: row.stock,
});

@Injectable()
export class TypeOrmProductRepository implements ProductRepository {
  constructor(
    @InjectRepository(ProductOrmEntity)
    private readonly repo: Repository<ProductOrmEntity>,
  ) {}

  findAll(): ResultAsync<Product[], DomainError> {
    return ResultAsync.fromPromise(
      this.repo.find({ order: { name: 'ASC' } }),
      toPersistenceError,
    ).map((rows) => rows.map(toProduct));
  }

  findById(id: string): ResultAsync<Product | null, DomainError> {
    return ResultAsync.fromPromise(this.repo.findOneBy({ id }), toPersistenceError).map(
      (row) => (row ? toProduct(row) : null),
    );
  }

  /**
   * Resta stock en una sola sentencia SQL condicionada (stock >= cantidad),
   * así dos compras simultáneas nunca dejan el stock en negativo.
   */
  decrementStock(id: string, quantity: number): ResultAsync<boolean, DomainError> {
    return ResultAsync.fromPromise(
      this.repo
        .createQueryBuilder()
        .update(ProductOrmEntity)
        .set({ stock: () => 'stock - :quantity' })
        .where('id = :id AND stock >= :quantity', { id, quantity })
        .execute(),
      toPersistenceError,
    ).map((result) => (result.affected ?? 0) > 0);
  }
}
