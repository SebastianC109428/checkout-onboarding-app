import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductPage } from './ProductPage';
import { backendApi } from '../../api/backend';
import { aProduct, renderWithStore } from '../../test/utils';

jest.mock('../../api/backend');
const api = jest.mocked(backendApi);

describe('ProductPage', () => {
  it('loads and shows the products', async () => {
    api.getProducts.mockResolvedValue([aProduct(), aProduct({ id: 'p2', name: 'Smartwatch' })]);
    renderWithStore(<ProductPage />);
    expect(screen.getByLabelText('Cargando productos')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Smartwatch' })).toBeInTheDocument();
  });

  it('starts the checkout when the customer clicks pay', async () => {
    api.getProducts.mockResolvedValue([aProduct()]);
    const { store } = renderWithStore(<ProductPage />);
    await userEvent.click(await screen.findByRole('button', { name: /pagar con tarjeta/i }));
    expect(store.getState().checkout).toMatchObject({ step: 'FORM', productId: 'p1', quantity: 1 });
  });

  it('shows an error and retries', async () => {
    api.getProducts.mockRejectedValueOnce(new Error('Sin conexión')).mockResolvedValue([aProduct()]);
    renderWithStore(<ProductPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { name: 'Audífonos Pulse' })).toBeInTheDocument();
  });

  it('shows an empty message when there are no products', async () => {
    api.getProducts.mockResolvedValue([]);
    renderWithStore(<ProductPage />);
    expect(await screen.findByText(/no hay productos/i)).toBeInTheDocument();
  });
});
