import {
  initialCheckoutState,
  type CheckoutState,
} from '../features/checkout/checkoutSlice';
import type { AppStore, RootState } from './store';

export const STORAGE_KEY = 'checkout-app/v1';
const VERSION = 1;

interface PersistedState {
  version: number;
  checkout: CheckoutState;
}

/**
 * Recupera el progreso del cliente tras un refresh. Solo se persiste el slice
 * de checkout, que no contiene datos sensibles (ni número de tarjeta, ni CVC,
 * ni tokens de pago).
 */
export const loadState = (storage: Storage = window.localStorage): Partial<RootState> | undefined => {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (parsed.version !== VERSION || !parsed.checkout) return undefined;
    return { checkout: { ...initialCheckoutState, ...parsed.checkout } };
  } catch {
    return undefined;
  }
};

export const saveState = (state: RootState, storage: Storage = window.localStorage): void => {
  try {
    const persisted: PersistedState = { version: VERSION, checkout: state.checkout };
    storage.setItem(STORAGE_KEY, JSON.stringify(persisted));
  } catch {
    // Almacenamiento lleno o bloqueado (modo privado): la app sigue funcionando.
  }
};

export const persistStore = (store: AppStore, storage: Storage = window.localStorage) => {
  let last = store.getState().checkout;
  return store.subscribe(() => {
    const state = store.getState();
    if (state.checkout === last) return;
    last = state.checkout;
    saveState(state, storage);
  });
};
