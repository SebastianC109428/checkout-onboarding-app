import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { setupStore, type RootState } from '../app/store';
import type { Product } from '../types';

export function renderWithStore(
  ui: ReactElement,
  { preloadedState, ...options }: { preloadedState?: Partial<RootState> } & RenderOptions = {},
) {
  const store = setupStore(preloadedState);
  return { store, ...render(<Provider store={store}>{ui}</Provider>, options) };
}

export const aProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 'p1',
  name: 'Audífonos Pulse',
  description: 'Bluetooth 5.3',
  imageUrl: 'http://img/p1.png',
  priceInCents: 18_990_000,
  stock: 12,
  ...overrides,
});

export const jsonResponse = (status: number, body: unknown) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }) as Response;
