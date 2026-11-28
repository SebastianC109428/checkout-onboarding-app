import { setupStore } from '../../app/store';
import { backendApi } from '../../api/backend';
import { fetchProducts } from './productsSlice';
import { aProduct } from '../../test/utils';

jest.mock('../../api/backend');
const api = jest.mocked(backendApi);

describe('productsSlice', () => {
  it('stores products when the fetch succeeds', async () => {
    api.getProducts.mockResolvedValue([aProduct()]);
    const store = setupStore();
    const promise = store.dispatch(fetchProducts());
    expect(store.getState().products.status).toBe('loading');
    await promise;
    expect(store.getState().products).toMatchObject({
      items: [aProduct()],
      status: 'succeeded',
      error: null,
    });
  });

  it('stores the error message when the fetch fails', async () => {
    api.getProducts.mockRejectedValue(new Error('Sin conexión'));
    const store = setupStore();
    await store.dispatch(fetchProducts());
    expect(store.getState().products.status).toBe('failed');
    expect(store.getState().products.error).toBe('Sin conexión');
  });

  it('uses a default message when the error has none', async () => {
    api.getProducts.mockRejectedValue(new Error(''));
    const store = setupStore();
    await store.dispatch(fetchProducts());
    expect(store.getState().products.error).toBeTruthy();
  });
});
