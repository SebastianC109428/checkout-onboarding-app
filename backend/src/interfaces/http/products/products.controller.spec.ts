import { NotFoundException } from '@nestjs/common';
import { errAsync, okAsync } from 'neverthrow';
import { ProductsController } from './products.controller';
import { GetProductsUseCase } from '../../../application/use-cases/get-products.use-case';
import { GetProductByIdUseCase } from '../../../application/use-cases/get-product-by-id.use-case';
import { Product } from '../../../domain/entities/product';
import { ProductResponse } from './product.response';

const product: Product = {
  id: '6f1c3f0e-8a52-4a5b-9d0e-1c2b3a4d5e6f',
  name: 'Producto',
  description: 'Desc',
  imageUrl: 'http://img',
  priceInCents: 1000,
  stock: 3,
};

describe('ProductsController', () => {
  const getProducts = { execute: jest.fn() };
  const getProductById = { execute: jest.fn() };
  const controller = new ProductsController(
    getProducts as unknown as GetProductsUseCase,
    getProductById as unknown as GetProductByIdUseCase,
  );

  it('GET /products returns the product list', async () => {
    getProducts.execute.mockReturnValue(okAsync([product]));
    const result = await controller.findAll();
    expect(result).toEqual([product]);
    expect(result[0]).toBeInstanceOf(ProductResponse);
  });

  it('GET /products/:id returns one product', async () => {
    getProductById.execute.mockReturnValue(okAsync(product));
    await expect(controller.findOne(product.id)).resolves.toEqual(product);
  });

  it('GET /products/:id throws 404 when not found', async () => {
    getProductById.execute.mockReturnValue(
      errAsync({ type: 'NOT_FOUND', entity: 'Product', id: product.id }),
    );
    await expect(controller.findOne(product.id)).rejects.toBeInstanceOf(NotFoundException);
  });
});
