import { Repository } from 'typeorm';
import { TypeOrmTransactionRepository } from './typeorm-transaction.repository';
import { TransactionOrmEntity } from '../entities/transaction.orm-entity';
import { TransactionStatus } from '../../../domain/entities/transaction';

const row: TransactionOrmEntity = {
  id: 't1',
  reference: 'REF-1',
  productId: 'p1',
  customerId: 'c1',
  quantity: 1,
  productAmountInCents: 1000,
  baseFeeInCents: 100,
  deliveryFeeInCents: 200,
  totalAmountInCents: 1300,
  currency: 'COP',
  status: TransactionStatus.PENDING,
  gatewayTransactionId: null,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

describe('TypeOrmTransactionRepository', () => {
  let ormRepo: Record<string, jest.Mock>;
  let repository: TypeOrmTransactionRepository;

  beforeEach(() => {
    ormRepo = {
      create: jest.fn((d: unknown) => d),
      save: jest.fn(),
      findOneBy: jest.fn(),
      findOneByOrFail: jest.fn(),
      merge: jest.fn((target: object, changes: object) => Object.assign(target, changes)),
      createQueryBuilder: jest.fn(),
    };
    repository = new TypeOrmTransactionRepository(
      ormRepo as unknown as Repository<TransactionOrmEntity>,
    );
  });

  it('create saves and maps the transaction', async () => {
    ormRepo.save.mockResolvedValue(row);
    const { id: _id, createdAt: _c, updatedAt: _u, ...data } = row;
    const result = await repository.create(data);
    expect(result._unsafeUnwrap()).toEqual(row);
    expect(ormRepo.create).toHaveBeenCalledWith(data);
  });

  it('findById returns the transaction or null', async () => {
    ormRepo.findOneBy.mockResolvedValueOnce(row).mockResolvedValueOnce(null);
    expect((await repository.findById('t1'))._unsafeUnwrap()).toEqual(row);
    expect((await repository.findById('x'))._unsafeUnwrap()).toBeNull();
  });

  it('update merges the changes and saves', async () => {
    ormRepo.findOneByOrFail.mockResolvedValue(structuredClone(row));
    ormRepo.save.mockImplementation((r: TransactionOrmEntity) => Promise.resolve(r));
    const result = await repository.update('t1', {
      status: TransactionStatus.APPROVED,
      gatewayTransactionId: 'gw-1',
    });
    expect(result._unsafeUnwrap()).toMatchObject({
      status: TransactionStatus.APPROVED,
      gatewayTransactionId: 'gw-1',
    });
  });

  it('update returns PERSISTENCE_ERROR when the row does not exist', async () => {
    ormRepo.findOneByOrFail.mockRejectedValue(new Error('not found'));
    const result = await repository.update('x', { status: TransactionStatus.ERROR });
    expect(result._unsafeUnwrapErr().type).toBe('PERSISTENCE_ERROR');
  });

  it('findByReference returns the transaction or null', async () => {
    ormRepo.findOneBy.mockResolvedValueOnce(row).mockResolvedValueOnce(null);
    expect((await repository.findByReference('REF-1'))._unsafeUnwrap()).toEqual(row);
    expect(ormRepo.findOneBy).toHaveBeenCalledWith({ reference: 'REF-1' });
    expect((await repository.findByReference('x'))._unsafeUnwrap()).toBeNull();
  });

  describe('transitionFromPending', () => {
    const buildQb = (result: object) => {
      const qb: Record<string, jest.Mock> = {};
      qb.update = jest.fn(() => qb);
      qb.set = jest.fn(() => qb);
      qb.where = jest.fn(() => qb);
      qb.execute = jest.fn().mockResolvedValue(result);
      return qb;
    };

    it('returns true when the PENDING row was updated', async () => {
      const qb = buildQb({ affected: 1 });
      ormRepo.createQueryBuilder.mockReturnValue(qb);
      const result = await repository.transitionFromPending('t1', {
        status: TransactionStatus.APPROVED,
        gatewayTransactionId: 'gw-1',
      });
      expect(result._unsafeUnwrap()).toBe(true);
      expect(qb.set).toHaveBeenCalledWith({
        status: TransactionStatus.APPROVED,
        gatewayTransactionId: 'gw-1',
      });
      expect(qb.where).toHaveBeenCalledWith('id = :id AND status = :pending', {
        id: 't1',
        pending: TransactionStatus.PENDING,
      });
    });

    it('returns false when the transaction was no longer PENDING', async () => {
      ormRepo.createQueryBuilder.mockReturnValue(buildQb({ affected: 0 }));
      const result = await repository.transitionFromPending('t1', {
        status: TransactionStatus.DECLINED,
      });
      expect(result._unsafeUnwrap()).toBe(false);
    });

    it('treats an undefined affected count as false', async () => {
      ormRepo.createQueryBuilder.mockReturnValue(buildQb({}));
      const result = await repository.transitionFromPending('t1', {
        status: TransactionStatus.ERROR,
      });
      expect(result._unsafeUnwrap()).toBe(false);
    });
  });
});
