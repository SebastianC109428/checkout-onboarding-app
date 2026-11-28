import { Repository } from 'typeorm';
import { ProductSeeder } from './product.seeder';
import { ProductOrmEntity } from '../entities/product.orm-entity';
import { SEED_PRODUCTS } from './products.seed-data';

describe('ProductSeeder', () => {
  let ormRepo: Record<string, jest.Mock>;
  let seeder: ProductSeeder;

  beforeEach(() => {
    ormRepo = { count: jest.fn(), create: jest.fn((d: unknown) => d), save: jest.fn() };
    seeder = new ProductSeeder(ormRepo as unknown as Repository<ProductOrmEntity>);
  });

  it('seeds products when the table is empty', async () => {
    ormRepo.count.mockResolvedValue(0);
    await seeder.onApplicationBootstrap();
    expect(ormRepo.save).toHaveBeenCalledWith(SEED_PRODUCTS);
  });

  it('does nothing when products already exist', async () => {
    ormRepo.count.mockResolvedValue(4);
    await seeder.onApplicationBootstrap();
    expect(ormRepo.save).not.toHaveBeenCalled();
  });

  it('seed data has valid prices and stock', () => {
    expect(SEED_PRODUCTS.length).toBeGreaterThan(0);
    for (const p of SEED_PRODUCTS) {
      expect(p.priceInCents).toBeGreaterThan(0);
      expect(p.stock).toBeGreaterThanOrEqual(0);
    }
  });
});
