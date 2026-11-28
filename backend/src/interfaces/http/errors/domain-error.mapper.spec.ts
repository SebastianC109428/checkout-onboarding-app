import { errAsync, okAsync } from 'neverthrow';
import { toHttpException, unwrapOrThrow } from './domain-error.mapper';
import { DomainError } from '../../../domain/errors';

describe('toHttpException', () => {
  const cases: [DomainError, number][] = [
    [{ type: 'VALIDATION_ERROR', message: 'bad' }, 400],
    [{ type: 'NOT_FOUND', entity: 'Product', id: '1' }, 404],
    [{ type: 'INSUFFICIENT_STOCK', productId: '1', available: 0 }, 409],
    [{ type: 'PAYMENT_GATEWAY_ERROR', message: 'x' }, 502],
    [{ type: 'PERSISTENCE_ERROR', message: 'secret sql detail' }, 500],
  ];

  it.each(cases)('maps %o to HTTP %i', (error, status) => {
    expect(toHttpException(error).getStatus()).toBe(status);
  });

  it('does not leak persistence details', () => {
    const ex = toHttpException({ type: 'PERSISTENCE_ERROR', message: 'secret sql detail' });
    expect(JSON.stringify(ex.getResponse())).not.toContain('secret');
  });
});

describe('unwrapOrThrow', () => {
  it('returns the value on success', async () => {
    await expect(unwrapOrThrow(okAsync(42))).resolves.toBe(42);
  });

  it('throws the mapped HTTP exception on error', async () => {
    await expect(
      unwrapOrThrow(errAsync<number, DomainError>({ type: 'NOT_FOUND', entity: 'X', id: '1' })),
    ).rejects.toMatchObject({ status: 404 });
  });
});
