import { setupStore, type RootState } from '../../app/store';
import { backendApi } from '../../api/backend';
import { ApiError } from '../../api/http';
import { initialCheckoutState } from './checkoutSlice';
import { initialPaymentSessionState } from './paymentSessionSlice';
import { payTransaction, refreshTransaction } from './transactionThunks';
import { aTransaction, acceptance, filledCheckout } from '../../test/fixtures';

jest.mock('../../api/backend');
const api = jest.mocked(backendApi);

const readyState = (overrides: Partial<RootState['checkout']> = {}): Partial<RootState> => ({
  checkout: { ...initialCheckoutState, ...filledCheckout, step: 'SUMMARY', ...overrides },
  paymentSession: { ...initialPaymentSessionState, acceptance, cardToken: 'tok_test_1' },
});

describe('payTransaction', () => {
  it('creates the transaction and moves to the status step', async () => {
    api.createTransaction.mockResolvedValue(aTransaction({ status: 'PENDING' }));
    const store = setupStore(readyState());

    const pending = store.dispatch(payTransaction());
    expect(store.getState().paymentSession.paying).toBe(true);
    await pending;

    const [payload, key] = api.createTransaction.mock.calls[0];
    expect(payload).toEqual({
      productId: 'p1',
      quantity: 1,
      customer: filledCheckout.customer,
      delivery: filledCheckout.delivery,
      payment: { cardToken: 'tok_test_1', acceptanceToken: 'acc', acceptPersonalAuth: 'auth', installments: 1 },
    });
    expect(key).toMatch(/^[0-9a-f-]{36}$/);
    const state = store.getState();
    expect(state.checkout.step).toBe('STATUS');
    expect(state.checkout.transaction?.status).toBe('PENDING');
    expect(state.checkout.idempotencyKey).toBe(key);
    expect(state.paymentSession).toMatchObject({ paying: false, cardToken: null });
  });

  it('reuses the stored idempotency key on retries', async () => {
    api.createTransaction.mockResolvedValue(aTransaction());
    const store = setupStore(readyState({ idempotencyKey: 'existing-key' }));
    await store.dispatch(payTransaction());
    expect(api.createTransaction.mock.calls[0][1]).toBe('existing-key');
  });

  it.each([
    [new ApiError(409, 'Insufficient stock'), /unidades suficientes/],
    [new ApiError(400, 'bad'), /revisa tus datos/i],
    [new ApiError(0, 'Sin conexión a internet'), /sin conexión/i],
    [new ApiError(500, 'boom'), /no pudimos procesar/i],
  ])('maps %p to a friendly message', async (error, message) => {
    api.createTransaction.mockRejectedValue(error);
    const store = setupStore(readyState());
    await store.dispatch(payTransaction());
    expect(store.getState().paymentSession.payError).toMatch(message);
    expect(store.getState().checkout.step).toBe('SUMMARY');
  });

  it('asks for the card again when the token is missing (after a refresh)', async () => {
    const store = setupStore({
      checkout: { ...initialCheckoutState, ...filledCheckout, step: 'SUMMARY' },
    });
    await store.dispatch(payTransaction());
    expect(api.createTransaction).not.toHaveBeenCalled();
    expect(store.getState().paymentSession.payError).toMatch(/vuelve a ingresar/i);
  });
});

describe('refreshTransaction', () => {
  it('stores the latest transaction state', async () => {
    api.getTransaction.mockResolvedValue(aTransaction({ status: 'DECLINED' }));
    const store = setupStore();
    await store.dispatch(refreshTransaction('t1'));
    expect(api.getTransaction).toHaveBeenCalledWith('t1');
    expect(store.getState().checkout.transaction?.status).toBe('DECLINED');
  });
});
