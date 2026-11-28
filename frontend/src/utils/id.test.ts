import { newIdempotencyKey } from './id';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('newIdempotencyKey', () => {
  it('uses crypto.randomUUID when available', () => {
    const randomUUID = jest.fn(() => '11111111-1111-4111-8111-111111111111' as const);
    expect(newIdempotencyKey({ randomUUID })).toBe('11111111-1111-4111-8111-111111111111');
  });

  it('falls back to a valid UUID v4', () => {
    expect(newIdempotencyKey(undefined)).toMatch(UUID_V4);
    expect(newIdempotencyKey({})).toMatch(UUID_V4);
  });

  it('works with the default crypto implementation', () => {
    expect(newIdempotencyKey()).toMatch(/^[0-9a-f-]{36}$/);
  });
});
