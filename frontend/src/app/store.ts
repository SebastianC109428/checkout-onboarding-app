import { combineReducers, configureStore } from '@reduxjs/toolkit';
import productsReducer from '../features/products/productsSlice';
import checkoutReducer from '../features/checkout/checkoutSlice';
import paymentSessionReducer from '../features/checkout/paymentSessionSlice';

const rootReducer = combineReducers({
  products: productsReducer,
  checkout: checkoutReducer,
  paymentSession: paymentSessionReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export const setupStore = (preloadedState?: Partial<RootState>) =>
  configureStore({ reducer: rootReducer, preloadedState });

export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];
