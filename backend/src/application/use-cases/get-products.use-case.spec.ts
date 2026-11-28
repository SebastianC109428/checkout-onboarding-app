import { errAsync, okAsync } from 'neverthrow';
import { GetProductsUseCase } from './get-products.use-case';
import { ProductRepository } from '../../domain/ports/repositories';
import { Product } from '../../domain/entities/product';

const product: Product = {
  id: 'p1',
  name: 'Producto',
  description: 'Desc',
  imageUrl: 'http://img',
  priceInCents: 1000,
  stock: 3,
};

const repoMock = (overrides: Partial<ProductRepository> = {}): ProductRepository => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  decrementStock: jest.fn(),
  ...overrides,
});

describe('GetProductsUseCase', () => {
  it('returns the products from the repository', async () => {
    const repo = repoMock({ findAll: jest.fn(() => okAsync([product])) });
    const result = await new GetProductsUseCase(repo).execute();
    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap()).toEqual([product]);
  });

  it('propagates repository errors', async () => {
    const repo = repoMock({
      findAll: jest.fn(() => errAsync({ type: 'PERSISTENCE_ERROR' as const, message: 'db down' })),
    });
    const result = await new GetProductsUseCase(repo).execute();
    expect(result._unsafeUnwrapErr()).toEqual({ type: 'PERSISTENCE_ERROR', message: 'db down' });
  });
});
