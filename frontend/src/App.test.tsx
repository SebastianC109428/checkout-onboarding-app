import { screen } from '@testing-library/react';
import App from './App';
import { backendApi } from './api/backend';
import { paymentGatewayApi } from './api/paymentGateway';
import { renderWithStore } from './test/utils';
import { initialCheckoutState, type CheckoutStep } from './features/checkout/checkoutSlice';
import { aTransaction, acceptance, fees, filledCheckout } from './test/fixtures';

jest.mock('./api/backend');
jest.mock('./api/paymentGateway');

describe('App', () => {
  beforeEach(() => {
    jest.mocked(backendApi).getProducts.mockResolvedValue([]);
    jest.mocked(backendApi).getFees.mockResolvedValue(fees);
    jest.mocked(paymentGatewayApi).getAcceptance.mockResolvedValue(acceptance);
  });

  const renderAt = (step: CheckoutStep) =>
    renderWithStore(<App />, {
      preloadedState: {
        checkout: { ...initialCheckoutState, ...filledCheckout, step, transaction: aTransaction() },
      },
    });

  it('renders the header and the product page', async () => {
    renderWithStore(<App />);
    expect(screen.getByText('Tienda Tech')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Productos' })).toBeInTheDocument();
    expect(await screen.findByText(/no hay productos/i)).toBeInTheDocument();
  });

  it('step FORM opens the payment modal', async () => {
    renderAt('FORM');
    expect(screen.getByRole('dialog', { name: 'Pago con tarjeta' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'política de privacidad' })).toBeInTheDocument();
  });

  it('step SUMMARY shows the summary backdrop', async () => {
    renderAt('SUMMARY');
    expect(screen.getByRole('dialog', { name: 'Resumen de tu compra' })).toBeInTheDocument();
    expect(await screen.findByText(/no hay productos/i)).toBeInTheDocument();
  });

  it('step STATUS shows the payment result instead of the products', () => {
    renderAt('STATUS');
    expect(screen.getByRole('heading', { name: '¡Pago aprobado!' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Productos' })).not.toBeInTheDocument();
  });
});
