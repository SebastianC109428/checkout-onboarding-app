import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PaymentModal } from './PaymentModal';
import { paymentGatewayApi } from '../../api/paymentGateway';
import { aProduct, renderWithStore } from '../../test/utils';
import { initialCheckoutState } from './checkoutSlice';
import { initialProductsState } from '../products/productsSlice';
import { initialPaymentSessionState } from './paymentSessionSlice';

jest.mock('../../api/paymentGateway');
const gateway = jest.mocked(paymentGatewayApi);

const acceptance = {
  acceptanceToken: 'acc',
  policyUrl: 'http://policy.pdf',
  personalAuthToken: 'auth',
  personalDataUrl: 'http://data.pdf',
};

/**
 * Por defecto los términos de la pasarela ya vienen cargados, para que no
 * queden actualizaciones asíncronas pendientes al terminar cada test.
 */
const renderModal = (checkoutOverrides = {}, { loadAcceptance = false } = {}) =>
  renderWithStore(<PaymentModal />, {
    preloadedState: {
      products: { ...initialProductsState, items: [aProduct()], status: 'succeeded' },
      checkout: { ...initialCheckoutState, step: 'FORM', productId: 'p1', quantity: 2, ...checkoutOverrides },
      paymentSession: loadAcceptance
        ? initialPaymentSessionState
        : { ...initialPaymentSessionState, acceptance, acceptanceStatus: 'succeeded' },
    },
  });

const fillValidForm = async () => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Número de tarjeta'), '4242424242424242');
  await user.type(screen.getByLabelText('Nombre en la tarjeta'), 'Ana Perez');
  await user.type(screen.getByLabelText('Vencimiento'), '1229');
  await user.type(screen.getByLabelText('CVC'), '123');
  await user.type(screen.getByLabelText('Nombre completo'), 'Ana Pérez');
  await user.type(screen.getByLabelText('Correo electrónico'), 'ana@mail.com');
  await user.type(screen.getByLabelText('Celular'), '3001234567');
  await user.type(screen.getByLabelText('Dirección'), 'Calle 10 # 20-30');
  await user.type(screen.getByLabelText('Ciudad'), 'Bogotá');
  await user.type(screen.getByLabelText('Departamento'), 'Cundinamarca');
  await user.type(screen.getByLabelText('Código postal'), '110111');
  await user.selectOptions(screen.getByLabelText('Cuotas'), '3');
  await user.click(screen.getByLabelText(/política de privacidad/i));
  await user.click(screen.getByLabelText(/tratamiento de mis datos/i));
  return user;
};

describe('PaymentModal', () => {
  beforeEach(() => {
    gateway.getAcceptance.mockResolvedValue(acceptance);
    gateway.tokenizeCard.mockResolvedValue('tok_test_1');
  });

  it('loads the acceptance terms and shows the order', async () => {
    renderModal({}, { loadAcceptance: true });
    expect(screen.getByRole('dialog', { name: 'Pago con tarjeta' })).toBeInTheDocument();
    expect(screen.getByText(/2 × Audífonos Pulse/)).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'política de privacidad' })).toHaveAttribute(
      'href',
      'http://policy.pdf',
    );
    expect(screen.getByRole('link', { name: /tratamiento de mis datos/ })).toHaveAttribute(
      'href',
      'http://data.pdf',
    );
  });

  it('formats the card number and detects the brand', async () => {
    renderModal();
    const input = screen.getByLabelText('Número de tarjeta');
    await userEvent.type(input, '5105105105105100');
    expect(input).toHaveValue('5105 1051 0510 5100');
    expect(screen.getByTestId('card-brand')).toHaveTextContent('Mastercard');
    await userEvent.clear(input);
    await userEvent.type(input, '4242');
    expect(screen.getByTestId('card-brand')).toHaveTextContent('VISA');
  });

  it('shows a field error after leaving it', async () => {
    renderModal();
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'ana@');
    await userEvent.tab();
    expect(screen.getByText('Ingresa un correo válido')).toBeInTheDocument();
  });

  it('shows all errors on submit and does not tokenize', async () => {
    renderModal();
    await screen.findByRole('link', { name: 'política de privacidad' });
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByText(/tarjeta VISA o Mastercard válida/)).toBeInTheDocument();
    expect(screen.getByText(/aceptar la política/)).toBeInTheDocument();
    expect(screen.getByText(/autorizar el tratamiento/)).toBeInTheDocument();
    expect(gateway.tokenizeCard).not.toHaveBeenCalled();
  });

  it('tokenizes the card and moves to the summary', async () => {
    const { store } = renderModal();
    await screen.findByRole('link', { name: 'política de privacidad' });
    const user = await fillValidForm();
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(gateway.tokenizeCard).toHaveBeenCalled();
    await screen.findByRole('button', { name: 'Continuar' });
    expect(store.getState().checkout.step).toBe('SUMMARY');
    expect(store.getState().checkout.installments).toBe(3);
  });

  it('shows the tokenization error', async () => {
    gateway.tokenizeCard.mockRejectedValue(new Error('422'));
    renderModal();
    await screen.findByRole('link', { name: 'política de privacidad' });
    const user = await fillValidForm();
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByText(/no pudimos validar tu tarjeta/i)).toBeInTheDocument();
  });

  it('prefills contact and delivery data when coming back', () => {
    renderModal({
      customer: { fullName: 'Ana Pérez', email: 'ana@mail.com', phone: '3001234567' },
      delivery: { address: 'Calle 1', city: 'Cali', region: 'Valle', postalCode: '760001' },
    });
    expect(screen.getByLabelText('Ciudad')).toHaveValue('Cali');
    expect(screen.getByLabelText('Número de tarjeta')).toHaveValue('');
  });

  it('lets the user retry loading the acceptance terms', async () => {
    gateway.getAcceptance.mockRejectedValueOnce(new Error('cors'));
    renderModal({}, { loadAcceptance: true });
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('link', { name: 'política de privacidad' })).toBeInTheDocument();
  });

  it.each([
    ['the close button', () => userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))],
    ['Escape', () => Promise.resolve(fireEvent.keyDown(document, { key: 'Escape' }))],
    ['the backdrop', () => userEvent.click(screen.getByRole('dialog').parentElement!)],
  ])('closes with %s', async (_label, close) => {
    const { store } = renderModal();
    await close();
    expect(store.getState().checkout.step).toBe('PRODUCT');
  });

  it('ignores other keys', () => {
    const { store } = renderModal();
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(store.getState().checkout.step).toBe('FORM');
  });

  it('works without the product loaded and does not refetch the terms', () => {
    renderWithStore(<PaymentModal />, {
      preloadedState: {
        checkout: { ...initialCheckoutState, step: 'FORM', productId: 'unknown' },
        paymentSession: { ...initialPaymentSessionState, acceptance, acceptanceStatus: 'succeeded' },
      },
    });
    expect(screen.queryByText(/Audífonos/)).not.toBeInTheDocument();
    expect(gateway.getAcceptance).not.toHaveBeenCalled();
  });
});
