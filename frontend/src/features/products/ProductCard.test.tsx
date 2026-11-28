import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductCard } from './ProductCard';
import { aProduct } from '../../test/utils';

describe('ProductCard', () => {
  it('shows name, description, price and stock', () => {
    render(<ProductCard product={aProduct()} onBuy={jest.fn()} />);
    expect(screen.getByRole('heading', { name: 'Audífonos Pulse' })).toBeInTheDocument();
    expect(screen.getByText('Bluetooth 5.3')).toBeInTheDocument();
    expect(screen.getByText(/189\.900/)).toBeInTheDocument();
    expect(screen.getByText('12 disponibles')).toBeInTheDocument();
  });

  it('calls onBuy with the selected quantity', async () => {
    const onBuy = jest.fn();
    render(<ProductCard product={aProduct()} onBuy={onBuy} />);
    await userEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad' }));
    await userEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad' }));
    await userEvent.click(screen.getByRole('button', { name: 'Disminuir cantidad' }));
    await userEvent.click(screen.getByRole('button', { name: /pagar con tarjeta/i }));
    expect(onBuy).toHaveBeenCalledWith('p1', 2);
  });

  it('limits the quantity to the available stock', async () => {
    render(<ProductCard product={aProduct({ stock: 2 })} onBuy={jest.fn()} />);
    const plus = screen.getByRole('button', { name: 'Aumentar cantidad' });
    await userEvent.click(plus);
    expect(plus).toBeDisabled();
    expect(screen.getByText('2 disponibles')).toBeInTheDocument();
  });

  it('disables the purchase when sold out', () => {
    render(<ProductCard product={aProduct({ stock: 0 })} onBuy={jest.fn()} />);
    expect(screen.getByText('Agotado')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pagar con tarjeta/i })).toBeDisabled();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });
});
