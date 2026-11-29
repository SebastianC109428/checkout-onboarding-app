import type { NextFunction, Request, Response } from 'express';
import { originVerifyMiddleware } from './origin-verify.middleware';

const run = (secret: string | undefined, headers: Record<string, string> = {}) => {
  const req = { headers } as unknown as Request;
  const json = jest.fn();
  const status = jest.fn(() => ({ json }));
  const res = { status } as unknown as Response;
  const next = jest.fn() as NextFunction;
  originVerifyMiddleware(secret)(req, res, next);
  return { status, json, next };
};

describe('originVerifyMiddleware', () => {
  it('lets everything through when no secret is configured', () => {
    expect(run(undefined).next).toHaveBeenCalled();
  });

  it('accepts requests with the right header', () => {
    expect(run('s3cret', { 'x-origin-verify': 's3cret' }).next).toHaveBeenCalled();
  });

  it('rejects requests without the header with 403', () => {
    const { status, json, next } = run('s3cret');
    expect(next).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith({ statusCode: 403, message: 'Forbidden' });
  });

  it('rejects requests with a wrong header', () => {
    expect(run('s3cret', { 'x-origin-verify': 'nope' }).next).not.toHaveBeenCalled();
  });
});
