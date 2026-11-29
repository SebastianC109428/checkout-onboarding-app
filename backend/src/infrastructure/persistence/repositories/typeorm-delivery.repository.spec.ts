import { Repository } from 'typeorm';
import { TypeOrmDeliveryRepository } from './typeorm-delivery.repository';
import { DeliveryOrmEntity } from '../entities/delivery.orm-entity';
import { DeliveryStatus } from '../../../domain/entities/delivery';

const row: DeliveryOrmEntity = {
  id: 'd1',
  transactionId: 't1',
  customerId: 'c1',
  address: 'Calle 1 # 2-3',
  city: 'Bogotá',
  region: 'Cundinamarca',
  postalCode: '110111',
  status: DeliveryStatus.PENDING,
  createdAt: new Date('2026-01-01'),
};

describe('TypeOrmDeliveryRepository', () => {
  let ormRepo: Record<string, jest.Mock>;
  let repository: TypeOrmDeliveryRepository;

  beforeEach(() => {
    ormRepo = {
      create: jest.fn((d: unknown) => d),
      save: jest.fn(),
      findOneBy: jest.fn(),
      findOneByOrFail: jest.fn(),
      merge: jest.fn((target: object, changes: object) => Object.assign(target, changes)),
    };
    repository = new TypeOrmDeliveryRepository(
      ormRepo as unknown as Repository<DeliveryOrmEntity>,
    );
  });

  it('create saves and maps the delivery', async () => {
    ormRepo.save.mockResolvedValue(row);
    const { id: _id, createdAt: _c, ...data } = row;
    expect((await repository.create(data))._unsafeUnwrap()).toEqual(row);
  });

  it('findById returns the delivery or null', async () => {
    ormRepo.findOneBy.mockResolvedValueOnce(row).mockResolvedValueOnce(null);
    expect((await repository.findById('d1'))._unsafeUnwrap()).toEqual(row);
    expect((await repository.findById('x'))._unsafeUnwrap()).toBeNull();
  });

  it('findByTransactionId returns the delivery or null', async () => {
    ormRepo.findOneBy.mockResolvedValueOnce(row).mockResolvedValueOnce(null);
    expect((await repository.findByTransactionId('t1'))._unsafeUnwrap()).toEqual(row);
    expect(ormRepo.findOneBy).toHaveBeenCalledWith({ transactionId: 't1' });
    expect((await repository.findByTransactionId('x'))._unsafeUnwrap()).toBeNull();
  });

  it('update merges the changes and saves', async () => {
    ormRepo.findOneByOrFail.mockResolvedValue(structuredClone(row));
    ormRepo.save.mockImplementation((r: DeliveryOrmEntity) => Promise.resolve(r));
    const result = await repository.update('d1', { status: DeliveryStatus.ASSIGNED });
    expect(result._unsafeUnwrap().status).toBe(DeliveryStatus.ASSIGNED);
  });

  it('create returns PERSISTENCE_ERROR on failure', async () => {
    ormRepo.save.mockRejectedValue(new Error('fk violation'));
    const { id: _id, createdAt: _c, ...data } = row;
    expect((await repository.create(data))._unsafeUnwrapErr().type).toBe('PERSISTENCE_ERROR');
  });
});
