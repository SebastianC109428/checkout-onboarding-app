import { Repository } from 'typeorm';
import { TypeOrmProductRepository } from './typeorm-product.repository';
import { ProductOrmEntity } from '../entities/product.orm-entity';

const row: ProductOrmEntity = {
  id: 'p1',
  name: 'Producto',
  description: 'Desc',
  imageUrl: 'http://img',
  priceInCents: 1000,
  stock: 5,
};

const buildQueryBuilder = (execute: jest.Mock) => {
  const qb: Record<string, jest.Mock> = {};
  qb.update = jest.fn(() => qb);
  qb.set = jest.fn(() => qb);
  qb.where = jest.fn(() => qb);
  qb.execute = execute;
  return qb;
};

describe('TypeOrmProductRepository', () => {
  let ormRepo: Record<string, jest.Mock>;
  let repository: TypeOrmProductRepository;

  beforeEach(() => {
    ormRepo = { find: jest.fn(), findOneBy: jest.fn(), createQueryBuilder: jest.fn() };
    repository = new TypeOrmProductRepository(ormRepo as unknown as Repository<ProductOrmEntity>);
  });

  it('findAll maps rows to domain products', async () => {
    ormRepo.find.mockResolvedValue([row]);
    const result = await repository.findAll();
    expect(result._unsafeUnwrap()).toEqual([row]);
    expect(ormRepo.find).toHaveBeenCalledWith({ order: { name: 'ASC' } });
  });

  it('findAll returns PERSISTENCE_ERROR when the query fails', async () => {
    ormRepo.find.mockRejectedValue(new Error('db down'));
    const result = await repository.findAll();
    expect(result._unsafeUnwrapErr()).toEqual({ type: 'PERSISTENCE_ERROR', message: 'db down' });
  });

  it('findById returns the product or null', async () => {
    ormRepo.findOneBy.mockResolvedValueOnce(row).mockResolvedValueOnce(null);
    expect((await repository.findById('p1'))._unsafeUnwrap()).toEqual(row);
    expect((await repository.findById('x'))._unsafeUnwrap()).toBeNull();
  });

  it('decrementStock returns true when a row was updated', async () => {
    const qb = buildQueryBuilder(jest.fn().mockResolvedValue({ affected: 1 }));
    ormRepo.createQueryBuilder.mockReturnValue(qb);
    const result = await repository.decrementStock('p1', 2);
    expect(result._unsafeUnwrap()).toBe(true);
    expect(qb.where).toHaveBeenCalledWith('id = :id AND stock >= :quantity', {
      id: 'p1',
      quantity: 2,
    });
  });

  it('decrementStock returns false when there was not enough stock', async () => {
    ormRepo.createQueryBuilder.mockReturnValue(
      buildQueryBuilder(jest.fn().mockResolvedValue({ affected: 0 })),
    );
    expect((await repository.decrementStock('p1', 99))._unsafeUnwrap()).toBe(false);
  });

  it('decrementStock treats an undefined affected count as false', async () => {
    ormRepo.createQueryBuilder.mockReturnValue(buildQueryBuilder(jest.fn().mockResolvedValue({})));
    expect((await repository.decrementStock('p1', 1))._unsafeUnwrap()).toBe(false);
  });
});
