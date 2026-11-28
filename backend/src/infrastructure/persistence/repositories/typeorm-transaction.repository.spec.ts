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
    ormRepo.findOneByOrFail.mockResolvedValue({ ...row });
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
});
