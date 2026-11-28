import { Repository } from 'typeorm';
import { TypeOrmCustomerRepository } from './typeorm-customer.repository';
import { CustomerOrmEntity } from '../entities/customer.orm-entity';

const row: CustomerOrmEntity = {
  id: 'c1',
  fullName: 'Ana Pérez',
  email: 'ana@mail.com',
  phone: '3001234567',
  createdAt: new Date('2026-01-01'),
};

describe('TypeOrmCustomerRepository', () => {
  let ormRepo: Record<string, jest.Mock>;
  let repository: TypeOrmCustomerRepository;

  beforeEach(() => {
    ormRepo = { findOneBy: jest.fn(), upsert: jest.fn(), findOneByOrFail: jest.fn() };
    repository = new TypeOrmCustomerRepository(
      ormRepo as unknown as Repository<CustomerOrmEntity>,
    );
  });

  it('findById returns the customer or null', async () => {
    ormRepo.findOneBy.mockResolvedValueOnce(row).mockResolvedValueOnce(null);
    expect((await repository.findById('c1'))._unsafeUnwrap()).toEqual(row);
    expect((await repository.findById('x'))._unsafeUnwrap()).toBeNull();
  });

  it('upsertByEmail normalizes the email and returns the stored customer', async () => {
    ormRepo.upsert.mockResolvedValue(undefined);
    ormRepo.findOneByOrFail.mockResolvedValue(row);
    const result = await repository.upsertByEmail({
      fullName: 'Ana Pérez',
      email: '  ANA@mail.com ',
      phone: '3001234567',
    });
    expect(result._unsafeUnwrap()).toEqual(row);
    expect(ormRepo.upsert).toHaveBeenCalledWith(
      { fullName: 'Ana Pérez', email: 'ana@mail.com', phone: '3001234567' },
      ['email'],
    );
  });

  it('upsertByEmail returns PERSISTENCE_ERROR on failure', async () => {
    ormRepo.upsert.mockRejectedValue('boom');
    const result = await repository.upsertByEmail({ fullName: 'A', email: 'a@a.co', phone: '1' });
    expect(result._unsafeUnwrapErr()).toEqual({
      type: 'PERSISTENCE_ERROR',
      message: 'Unknown persistence error',
    });
  });
});
