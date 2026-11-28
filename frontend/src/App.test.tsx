import { screen } from '@testing-library/react';
import App from './App';
import { backendApi } from './api/backend';
import { renderWithStore } from './test/utils';

jest.mock('./api/backend');

describe('App', () => {
  it('renders the header and the product page', async () => {
    jest.mocked(backendApi).getProducts.mockResolvedValue([]);
    renderWithStore(<App />);
    expect(screen.getByText('Tienda Tech')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Productos' })).toBeInTheDocument();
    expect(await screen.findByText(/no hay productos/i)).toBeInTheDocument();
  });
});
