import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SummaryBackdrop } from './SummaryBackdrop';
import { backendApi } from '../../api/backend';
import { aProduct, renderWithStore } from '../../test/utils';
import { aTransaction, acceptance, fees, filledCheckout } from '../../test/fixtures';
import { initialCheckoutState } from './checkoutSlice';
import { initialPaymentSessionState } from './paymentSessionSlice';
import { initialProductsState } from '../products/productsSlice';
import type { RootState } from '../../app/store';

jest.mock('../../api/backend');
const api = jest.mocked(backendApi);

const renderSummary = ({
  withFees = true,
  cardToken = 'tok_test_1' as string | null,
  quantity = 2,
}: { withFees?: boolean; cardToken?: string | null; quantity?: number } = {}) => {
  const preloadedState: Partial<RootState> = {
    products: {
      ...initialProductsState,
      items: [aProduct()],
      status: 'succeeded',
      ...(withFees ? { fees, feesStatus: 'succeeded' as const } : {}),
    },
    checkout: { ...initialCheckoutState, ...filledCheckout, quantity, step: 'SUMMARY' },
    paymentSession: { ...initialPaymentSessionState, acceptance, cardToken },
  };
  return renderWithStore(<SummaryBackdrop />, { preloadedState });
};

describe('SummaryBackdrop', () => {
  it('shows product amount, base fee, delivery fee and total', () => {
    renderSummary();
    expect(screen.getByRole('dialog', { name: 'Resumen de tu compra' })).toBeInTheDocument();
    expect(screen.getByText('Audífonos Pulse × 2')).toBeInTheDocument();
    expect(screen.getByText(/379\.800/)).toBeInTheDocument(); // 2 × 189.900
    expect(screen.getByText(/3\.000/)).toBeInTheDocument();
    expect(screen.getByText(/10\.000/)).toBeInTheDocument();
    expect(screen.getAllByText(/392\.800/).length).toBeGreaterThan(0); // total
    expect(screen.getByText(/VISA •••• 4242/)).toBeInTheDocument();
    expect(screen.getByText(/Calle 10 # 20-30, Bogotá/)).toBeInTheDocument();
  });

  it('pays and moves to the status step', async () => {
    api.createTransaction.mockResolvedValue(aTransaction());
    const { store } = renderSummary();
    await userEvent.click(screen.getByRole('button', { name: /pagar/i }));
    expect(api.createTransaction).toHaveBeenCalled();
    expect(store.getState().checkout.step).toBe('STATUS');
  });

  it('shows the payment error', async () => {
    const { ApiError } = jest.requireActual('../../api/http');
    api.createTransaction.mockRejectedValue(new ApiError(409, 'stock'));
    renderSummary();
    await userEvent.click(screen.getByRole('button', { name: /pagar/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/unidades suficientes/);
  });

  it('asks for the card again when the token was lost after a refresh', async () => {
    const { store } = renderSummary({ cardToken: null });
    expect(screen.getByRole('status')).toHaveTextContent(/no guardamos los datos de tu tarjeta/);
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar tarjeta' }));
    expect(store.getState().checkout.step).toBe('FORM');
  });

  it('loads the fees when missing', async () => {
    api.getFees.mockResolvedValue(fees);
    renderSummary({ withFees: false });
    expect(screen.getByText('Calculando total…')).toBeInTheDocument();
    expect(await screen.findByText('Tarifa base')).toBeInTheDocument();
  });

  it('lets the user retry when the fees fail', async () => {
    api.getFees.mockRejectedValueOnce(new Error('down')).mockResolvedValue(fees);
    renderSummary({ withFees: false });
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Tarifa base')).toBeInTheDocument();
  });

  it.each([
    ['Editar datos', 'FORM'],
    ['Cancelar', 'PRODUCT'],
  ])('"%s" goes to %s', async (label, step) => {
    const { store } = renderSummary();
    await userEvent.click(screen.getByRole('button', { name: label }));
    expect(store.getState().checkout.step).toBe(step);
  });

  it('shows installments in plural', () => {
    renderWithStore(<SummaryBackdrop />, {
      preloadedState: {
        products: { ...initialProductsState, items: [aProduct()], status: 'succeeded', fees, feesStatus: 'succeeded' },
        checkout: {
          ...initialCheckoutState,
          ...filledCheckout,
          installments: 3,
          card: { brand: 'MASTERCARD', last4: '5100', holder: 'Ana' },
          step: 'SUMMARY',
        },
        paymentSession: { ...initialPaymentSessionState, acceptance, cardToken: 't' },
      },
    });
    expect(screen.getByText(/Mastercard •••• 5100 · 3 cuotas/)).toBeInTheDocument();
  });
});
