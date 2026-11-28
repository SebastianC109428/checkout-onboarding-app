import { loadState, persistStore, saveState, STORAGE_KEY } from './persistence';
import { setupStore } from './store';
import { initialCheckoutState, startCheckout } from '../features/checkout/checkoutSlice';

describe('persistence', () => {
  it('returns undefined when nothing is stored', () => {
    expect(loadState(window.localStorage)).toBeUndefined();
  });

  it('saves and restores the checkout progress', () => {
    const store = setupStore();
    store.dispatch(startCheckout({ productId: 'p1', quantity: 2 }));
    saveState(store.getState(), window.localStorage);

    expect(loadState(window.localStorage)).toEqual({
      checkout: { ...initialCheckoutState, step: 'FORM', productId: 'p1', quantity: 2 },
    });
  });

  it('only persists the checkout slice', () => {
    saveState(setupStore().getState(), window.localStorage);
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(Object.keys(raw)).toEqual(['version', 'checkout']);
  });

  it.each([
    ['invalid JSON', '{not json'],
    ['another version', JSON.stringify({ version: 99, checkout: {} })],
    ['missing checkout', JSON.stringify({ version: 1 })],
  ])('ignores %s', (_label, raw) => {
    window.localStorage.setItem(STORAGE_KEY, raw);
    expect(loadState(window.localStorage)).toBeUndefined();
  });

  it('does not throw when storage is unavailable', () => {
    const broken = {
      setItem: () => {
        throw new Error('QuotaExceeded');
      },
    } as unknown as Storage;
    expect(() => saveState(setupStore().getState(), broken)).not.toThrow();
  });

  it('persistStore saves only when the checkout slice changes', () => {
    const storage = { setItem: jest.fn() } as unknown as Storage;
    const store = setupStore();
    const unsubscribe = persistStore(store, storage);

    store.dispatch({ type: 'unrelated/action' });
    expect(storage.setItem).not.toHaveBeenCalled();

    store.dispatch(startCheckout({ productId: 'p1', quantity: 1 }));
    expect(storage.setItem).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});
