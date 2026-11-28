import { okAsync } from 'neverthrow';
import { GetCustomerUseCase } from './get-customer.use-case';
import { GetDeliveryUseCase } from './get-delivery.use-case';
import {
  aCustomer,
  aDelivery,
  mockCustomerRepo,
  mockDeliveryRepo,
} from '../../test-utils/fixtures';

describe('GetCustomerUseCase', () => {
  it('returns the customer', async () => {
    const repo = mockCustomerRepo();
    repo.findById.mockReturnValue(okAsync(aCustomer()));
    expect((await new GetCustomerUseCase(repo).execute('c'))._unsafeUnwrap()).toEqual(aCustomer());
  });

  it('returns NOT_FOUND', async () => {
    const repo = mockCustomerRepo();
    repo.findById.mockReturnValue(okAsync(null));
    expect((await new GetCustomerUseCase(repo).execute('c'))._unsafeUnwrapErr()).toEqual({
      type: 'NOT_FOUND',
      entity: 'Customer',
      id: 'c',
    });
  });
});

describe('GetDeliveryUseCase', () => {
  it('returns the delivery', async () => {
    const repo = mockDeliveryRepo();
    repo.findById.mockReturnValue(okAsync(aDelivery()));
    expect((await new GetDeliveryUseCase(repo).execute('d'))._unsafeUnwrap()).toEqual(aDelivery());
  });

  it('returns NOT_FOUND', async () => {
    const repo = mockDeliveryRepo();
    repo.findById.mockReturnValue(okAsync(null));
    expect((await new GetDeliveryUseCase(repo).execute('d'))._unsafeUnwrapErr().type).toBe(
      'NOT_FOUND',
    );
  });
});
