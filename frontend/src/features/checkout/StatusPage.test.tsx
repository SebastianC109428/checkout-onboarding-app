import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MAX_POLL_ATTEMPTS, StatusPage } from './StatusPage';
import { backendApi } from '../../api/backend';
import { aProduct, renderWithStore } from '../../test/utils';
import { aTransaction, filledCheckout } from '../../test/fixtures';
import { initialCheckoutState } from './checkoutSlice';
import type { Transaction } from '../../types';

jest.mock('../../api/backend');
const api = jest.mocked(backendApi);

const renderStatus = (transaction: Transaction | null, props = {}) =>
  renderWithStore(<StatusPage pollIntervalMs={5} redirectAfterMs={60_000} {...props} />, {
    preloadedState: {
      checkout: { ...initialCheckoutState, ...filledCheckout, step: 'STATUS', transaction },
    },
  });

/** Volver a la tienda recarga los productos; se espera a que termine. */
const waitForStoreReload = (store: { getState: () => { products: { status: string } } }) =>
  waitFor(() => expect(store.getState().products.status).toBe('succeeded'));

describe('StatusPage', () => {
  beforeEach(() => {
    api.getProducts.mockResolvedValue([aProduct({ stock: 11 })]);
  });

  it('shows an approved payment with the receipt', () => {
    renderStatus(aTransaction());
    expect(screen.getByRole('heading', { name: '¡Pago aprobado!' })).toBeInTheDocument();
    expect(screen.getByText('ref-123')).toBeInTheDocument();
    expect(screen.getByText(/202\.900/)).toBeInTheDocument();
    expect(screen.getByText('Calle 10 # 20-30, Bogotá')).toBeInTheDocument();
  });

  it.each([
    ['DECLINED', 'Pago rechazado'],
    ['VOIDED', 'Pago anulado'],
    ['ERROR', 'No pudimos procesar el pago'],
  ] as const)('shows %s', (status, title) => {
    renderStatus(aTransaction({ status }));
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(screen.queryByText('Entrega en')).not.toBeInTheDocument();
  });

  it('explains when the payment was approved but the stock ran out', () => {
    renderStatus(aTransaction({ delivery: { ...aTransaction().delivery!, status: 'CANCELLED' } }));
    expect(screen.getByText(/se agotó/)).toBeInTheDocument();
  });

  it('goes back to the store and reloads the stock', async () => {
    const { store } = renderStatus(aTransaction());
    await userEvent.click(screen.getByRole('button', { name: 'Volver a la tienda' }));
    expect(store.getState().checkout).toEqual(initialCheckoutState);
    expect(api.getProducts).toHaveBeenCalled();
    await waitForStoreReload(store);
  });

  it('redirects automatically after a final status', async () => {
    const { store } = renderStatus(aTransaction(), { redirectAfterMs: 10 });
    await screen.findByText('¡Pago aprobado!');
    await waitFor(() => expect(store.getState().checkout.step).toBe('PRODUCT'));
    await waitForStoreReload(store);
  });

  it('polls while PENDING until the payment is final', async () => {
    api.getTransaction
      .mockResolvedValueOnce(aTransaction({ status: 'PENDING' }))
      .mockResolvedValue(aTransaction({ status: 'APPROVED' }));
    renderStatus(aTransaction({ status: 'PENDING' }));
    expect(screen.getByRole('heading', { name: 'Procesando tu pago…' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: '¡Pago aprobado!' })).toBeInTheDocument();
    expect(api.getTransaction).toHaveBeenCalledWith('t1');
  });

  it('stops polling after the max attempts and lets the user retry', async () => {
    api.getTransaction.mockResolvedValue(aTransaction({ status: 'PENDING' }));
    renderStatus(aTransaction({ status: 'PENDING' }));
    expect(
      await screen.findByRole('heading', { name: 'Tu pago sigue en proceso' }, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(api.getTransaction).toHaveBeenCalledTimes(MAX_POLL_ATTEMPTS);

    api.getTransaction.mockResolvedValue(aTransaction({ status: 'APPROVED' }));
    await userEvent.click(screen.getByRole('button', { name: 'Consultar de nuevo' }));
    expect(await screen.findByRole('heading', { name: '¡Pago aprobado!' })).toBeInTheDocument();
  });

  it('lets the user leave while the payment is still pending', async () => {
    api.getTransaction.mockResolvedValue(aTransaction({ status: 'PENDING' }));
    const { store } = renderStatus(aTransaction({ status: 'PENDING' }));
    await userEvent.click(
      await screen.findByRole('button', { name: 'Volver a la tienda' }, { timeout: 3000 }),
    );
    expect(store.getState().checkout.step).toBe('PRODUCT');
    await waitForStoreReload(store);
  });

  it('handles a missing transaction', async () => {
    const { store } = renderStatus(null);
    await userEvent.click(screen.getByRole('button', { name: 'Volver a la tienda' }));
    expect(store.getState().checkout.step).toBe('PRODUCT');
    await waitForStoreReload(store);
  });
});
