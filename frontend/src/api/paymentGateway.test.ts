import { paymentGatewayApi } from './paymentGateway';
import { jsonResponse } from '../test/utils';

describe('paymentGatewayApi', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });

  it('getAcceptance reads both acceptance tokens with the public key', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        data: {
          presigned_acceptance: { acceptance_token: 'acc', permalink: 'http://policy.pdf' },
          presigned_personal_data_auth: { acceptance_token: 'auth', permalink: 'http://data.pdf' },
        },
      }),
    );
    await expect(paymentGatewayApi.getAcceptance()).resolves.toEqual({
      acceptanceToken: 'acc',
      policyUrl: 'http://policy.pdf',
      personalAuthToken: 'auth',
      personalDataUrl: 'http://data.pdf',
    });
    expect(fetchMock.mock.calls[0][0]).toBe('http://gateway.test/v1/merchants/pub_test_key');
  });

  it('tokenizeCard sends the card to the gateway and returns the token', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { data: { id: 'tok_test_1' } }));
    const token = await paymentGatewayApi.tokenizeCard({
      number: '4242424242424242',
      cvc: '123',
      expMonth: '12',
      expYear: '29',
      holder: 'Ana Perez',
    });
    expect(token).toBe('tok_test_1');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://gateway.test/v1/tokens/cards');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer pub_test_key' });
    expect(JSON.parse(init.body as string)).toEqual({
      number: '4242424242424242',
      cvc: '123',
      exp_month: '12',
      exp_year: '29',
      card_holder: 'Ana Perez',
    });
  });
});
