import { Logger } from '@nestjs/common';
import {
  buildIntegritySignature,
  HttpPaymentGatewayAdapter,
  toTransactionStatus,
} from './http-payment-gateway.adapter';
import { TransactionStatus } from '../../domain/entities/transaction';
import { ChargeRequest } from '../../domain/ports/payment-gateway.port';

const config = {
  baseUrl: 'https://gateway.test/v1',
  privateKey: 'prv_test_key',
  integritySecret: 'test_integrity_secret',
};

const request: ChargeRequest = {
  reference: 'REF-1',
  amountInCents: 2_490_000,
  currency: 'COP',
  customerEmail: 'ana@mail.com',
  cardToken: 'tok_test_1',
  acceptanceToken: 'acc',
  acceptPersonalAuth: 'auth',
  installments: 1,
  customerIp: '1.2.3.4',
};

const jsonResponse = (status: number, body: unknown) =>
  ({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) }) as Response;

describe('buildIntegritySignature', () => {
  it('matches the example from the provider documentation', () => {
    expect(
      buildIntegritySignature(
        'sk8-438k4-xmxm392-sn2m',
        2490000,
        'COP',
        'prod_integrity_Z5mMke9x0k8gpErbDqwrJXMqsI6SFli6',
      ),
    ).toBe('37c8407747e595535433ef8f6a811d853cd943046624a0ec04662b17bbf33bf5');
  });
});

describe('toTransactionStatus', () => {
  it('maps known statuses and defaults unknown ones to PENDING', () => {
    expect(toTransactionStatus('APPROVED')).toBe(TransactionStatus.APPROVED);
    expect(toTransactionStatus('SOMETHING_NEW')).toBe(TransactionStatus.PENDING);
  });
});

describe('HttpPaymentGatewayAdapter', () => {
  beforeAll(() => jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined));

  it('creates a CARD transaction with the signature and private key', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValue(jsonResponse(201, { data: { id: 'gw-1', status: 'PENDING' } }));
    const adapter = new HttpPaymentGatewayAdapter(config, fetchFn);

    const result = await adapter.charge(request);

    expect(result._unsafeUnwrap()).toEqual({
      gatewayTransactionId: 'gw-1',
      status: TransactionStatus.PENDING,
    });
    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://gateway.test/v1/transactions');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer prv_test_key');
    expect(JSON.parse(init.body as string)).toEqual({
      acceptance_token: 'acc',
      accept_personal_auth: 'auth',
      amount_in_cents: 2_490_000,
      currency: 'COP',
      signature: buildIntegritySignature('REF-1', 2_490_000, 'COP', 'test_integrity_secret'),
      customer_email: 'ana@mail.com',
      reference: 'REF-1',
      payment_method: { type: 'CARD', token: 'tok_test_1', installments: 1 },
      ip: '1.2.3.4',
    });
  });

  it('omits the ip when it is unknown', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValue(jsonResponse(201, { data: { id: 'gw-1', status: 'PENDING' } }));
    await new HttpPaymentGatewayAdapter(config, fetchFn).charge({ ...request, customerIp: undefined });
    const body = JSON.parse((fetchFn.mock.calls[0] as [string, RequestInit])[1].body as string);
    expect(body).not.toHaveProperty('ip');
  });

  it('queries the transaction status', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValue(jsonResponse(200, { data: { id: 'gw-1', status: 'APPROVED' } }));
    const result = await new HttpPaymentGatewayAdapter(config, fetchFn).getStatus('gw-1');
    expect(result._unsafeUnwrap().status).toBe(TransactionStatus.APPROVED);
    expect(fetchFn.mock.calls[0][0]).toBe('https://gateway.test/v1/transactions/gw-1');
  });

  it('maps HTTP errors to PAYMENT_GATEWAY_ERROR', async () => {
    const fetchFn = jest.fn().mockResolvedValue(jsonResponse(422, { error: { type: 'INPUT' } }));
    const result = await new HttpPaymentGatewayAdapter(config, fetchFn).charge(request);
    expect(result._unsafeUnwrapErr()).toEqual({
      type: 'PAYMENT_GATEWAY_ERROR',
      message: 'Payment gateway responded 422',
    });
  });

  it('handles error responses without a JSON body', async () => {
    const fetchFn = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error('not json')),
    });
    const result = await new HttpPaymentGatewayAdapter(config, fetchFn).getStatus('gw-1');
    expect(result._unsafeUnwrapErr().type).toBe('PAYMENT_GATEWAY_ERROR');
  });

  it('maps network failures to PAYMENT_GATEWAY_ERROR', async () => {
    const fetchFn = jest.fn().mockRejectedValue(new Error('ECONNRESET'));
    const result = await new HttpPaymentGatewayAdapter(config, fetchFn).charge(request);
    expect(result._unsafeUnwrapErr()).toEqual({
      type: 'PAYMENT_GATEWAY_ERROR',
      message: 'ECONNRESET',
    });
  });

  it('handles non-Error rejections', async () => {
    const fetchFn = jest.fn().mockRejectedValue('boom');
    const result = await new HttpPaymentGatewayAdapter(config, fetchFn).charge(request);
    expect(result._unsafeUnwrapErr().message).toBe('Unknown payment gateway error');
  });
});
