import { Module } from '@nestjs/common';
import { PersistenceModule } from '../../../infrastructure/persistence/persistence.module';
import { PRODUCT_REPOSITORY, ProductRepository } from '../../../domain/ports/repositories';
import { GetProductsUseCase } from '../../../application/use-cases/get-products.use-case';
import { GetProductByIdUseCase } from '../../../application/use-cases/get-product-by-id.use-case';
import { ProductsController } from './products.controller';

@Module({
  imports: [PersistenceModule],
  controllers: [ProductsController],
  providers: [
    {
      provide: GetProductsUseCase,
      useFactory: (repo: ProductRepository) => new GetProductsUseCase(repo),
      inject: [PRODUCT_REPOSITORY],
    },
    {
      provide: GetProductByIdUseCase,
      useFactory: (repo: ProductRepository) => new GetProductByIdUseCase(repo),
      inject: [PRODUCT_REPOSITORY],
    },
  ],
})
export class ProductsModule {}
