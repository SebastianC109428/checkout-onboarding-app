import { errAsync, okAsync } from 'neverthrow';
import { GetProductByIdUseCase } from './get-product-by-id.use-case';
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

const repoWith = (findById: ProductRepository['findById']): ProductRepository => ({
  findAll: jest.fn(),
  findById,
  decrementStock: jest.fn(),
});

describe('GetProductByIdUseCase', () => {
  it('returns the product when it exists', async () => {
    const result = await new GetProductByIdUseCase(repoWith(() => okAsync(product))).execute('p1');
    expect(result._unsafeUnwrap()).toEqual(product);
  });

  it('returns NOT_FOUND when the product does not exist', async () => {
    const result = await new GetProductByIdUseCase(repoWith(() => okAsync(null))).execute('nope');
    expect(result._unsafeUnwrapErr()).toEqual({ type: 'NOT_FOUND', entity: 'Product', id: 'nope' });
  });

  it('propagates repository errors', async () => {
    const result = await new GetProductByIdUseCase(
      repoWith(() => errAsync({ type: 'PERSISTENCE_ERROR' as const, message: 'x' })),
    ).execute('p1');
    expect(result._unsafeUnwrapErr().type).toBe('PERSISTENCE_ERROR');
  });
});
