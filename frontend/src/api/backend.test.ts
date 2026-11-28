import { backendApi, type CreateTransactionPayload } from './backend';
import { jsonResponse } from '../test/utils';

describe('backendApi', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset().mockResolvedValue(jsonResponse(200, {}));
    global.fetch = fetchMock;
  });

  it('getProducts calls GET /products', async () => {
    await backendApi.getProducts();
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/products');
  });

  it('getFees calls GET /checkout/fees', async () => {
    await backendApi.getFees();
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/checkout/fees');
  });

  it('createTransaction POSTs the payload with the idempotency key', async () => {
    const payload = { productId: 'p1', quantity: 1 } as CreateTransactionPayload;
    await backendApi.createTransaction(payload, 'key-1');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://api.test/api/transactions');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(payload);
    expect(init.headers).toMatchObject({ 'Idempotency-Key': 'key-1' });
  });

  it('getTransaction calls GET /transactions/:id', async () => {
    await backendApi.getTransaction('t 1');
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/transactions/t%201');
  });
});
