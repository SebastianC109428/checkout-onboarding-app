import { setupStore } from '../../app/store';
import { paymentGatewayApi } from '../../api/paymentGateway';
import { startCheckout } from './checkoutSlice';
import { clearPaymentSession, fetchAcceptance, preparePayment } from './paymentSessionSlice';
import { validFormValues } from '../../test/fixtures';

jest.mock('../../api/paymentGateway');
const gateway = jest.mocked(paymentGatewayApi);

const acceptance = {
  acceptanceToken: 'acc',
  policyUrl: 'http://p',
  personalAuthToken: 'auth',
  personalDataUrl: 'http://d',
};

describe('paymentSessionSlice', () => {
  it('fetchAcceptance stores the acceptance tokens', async () => {
    gateway.getAcceptance.mockResolvedValue(acceptance);
    const store = setupStore();
    const pending = store.dispatch(fetchAcceptance());
    expect(store.getState().paymentSession.acceptanceStatus).toBe('loading');
    await pending;
    expect(store.getState().paymentSession).toMatchObject({
      acceptanceStatus: 'succeeded',
      acceptance,
    });
  });

  it('fetchAcceptance marks failures', async () => {
    gateway.getAcceptance.mockRejectedValue(new Error('cors'));
    const store = setupStore();
    await store.dispatch(fetchAcceptance());
    expect(store.getState().paymentSession.acceptanceStatus).toBe('failed');
  });

  it('preparePayment tokenizes the card and moves to the summary without storing card data', async () => {
    gateway.tokenizeCard.mockResolvedValue('tok_test_1');
    const store = setupStore();
    store.dispatch(startCheckout({ productId: 'p1', quantity: 1 }));

    const pending = store.dispatch(preparePayment({ ...validFormValues, installments: 3 }));
    expect(store.getState().paymentSession.tokenizing).toBe(true);
    await pending;

    expect(gateway.tokenizeCard).toHaveBeenCalledWith({
      number: '4242424242424242',
      cvc: '123',
      expMonth: '12',
      expYear: '29',
      holder: 'Ana Perez',
    });
    const { checkout, paymentSession } = store.getState();
    expect(paymentSession.cardToken).toBe('tok_test_1');
    expect(checkout).toMatchObject({
      step: 'SUMMARY',
      installments: 3,
      card: { brand: 'VISA', last4: '4242', holder: 'Ana Perez' },
      customer: { fullName: 'Ana Pérez', email: 'ana@mail.com', phone: '3001234567' },
      delivery: { city: 'Bogotá', postalCode: '110111' },
    });
    const serialized = JSON.stringify(checkout);
    expect(serialized).not.toContain('4242424242424242');
    expect(serialized).not.toContain('"123"');
  });

  it('preparePayment shows an error when tokenization fails', async () => {
    gateway.tokenizeCard.mockRejectedValue(new Error('422'));
    const store = setupStore();
    store.dispatch(startCheckout({ productId: 'p1', quantity: 1 }));
    await store.dispatch(preparePayment(validFormValues));
    expect(store.getState().paymentSession).toMatchObject({ tokenizing: false, cardToken: null });
    expect(store.getState().paymentSession.error).toMatch(/no pudimos validar/i);
    expect(store.getState().checkout.step).toBe('FORM');
  });

  it('preparePayment rejects invalid card data without calling the gateway', async () => {
    gateway.tokenizeCard.mockClear();
    const store = setupStore();
    await store.dispatch(preparePayment({ ...validFormValues, expiry: 'bad' }));
    expect(gateway.tokenizeCard).not.toHaveBeenCalled();
    expect(store.getState().paymentSession.error).toBeTruthy();
  });

  it('clearPaymentSession resets the session', () => {
    const store = setupStore();
    store.dispatch(clearPaymentSession());
    expect(store.getState().paymentSession.cardToken).toBeNull();
  });
});
