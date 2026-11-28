import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Transaction } from '../../types';

/** Pasos del flujo: 1 Producto → 2 Tarjeta/Entrega → 3 Resumen → 4 Estado final → 5 Producto */
export type CheckoutStep = 'PRODUCT' | 'FORM' | 'SUMMARY' | 'STATUS';

export const MAX_UNITS_PER_ORDER = 5;

export interface CustomerInfo {
  fullName: string;
  email: string;
  phone: string;
}

export interface DeliveryInfo {
  address: string;
  city: string;
  region: string;
  postalCode: string;
}

/** Solo datos NO sensibles de la tarjeta (nunca número completo ni CVC). */
export interface CardSummary {
  brand: 'VISA' | 'MASTERCARD';
  last4: string;
  holder: string;
}

/**
 * Este estado se guarda en localStorage para recuperar el progreso al
 * refrescar. Por diseño no contiene datos sensibles.
 */
export interface CheckoutState {
  step: CheckoutStep;
  productId: string | null;
  quantity: number;
  customer: CustomerInfo | null;
  delivery: DeliveryInfo | null;
  card: CardSummary | null;
  installments: number;
  /** Se reutiliza si el cliente reintenta el pago: el backend no cobra dos veces. */
  idempotencyKey: string | null;
  transaction: Transaction | null;
}

export const initialCheckoutState: CheckoutState = {
  step: 'PRODUCT',
  productId: null,
  quantity: 1,
  customer: null,
  delivery: null,
  card: null,
  installments: 1,
  idempotencyKey: null,
  transaction: null,
};

const clampQuantity = (quantity: number) =>
  Math.min(MAX_UNITS_PER_ORDER, Math.max(1, Math.floor(quantity)));

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: initialCheckoutState,
  reducers: {
    startCheckout(state, action: PayloadAction<{ productId: string; quantity: number }>) {
      state.step = 'FORM';
      state.productId = action.payload.productId;
      state.quantity = clampQuantity(action.payload.quantity);
      state.idempotencyKey = null;
      state.transaction = null;
    },
    submitPaymentDetails(
      state,
      action: PayloadAction<{
        customer: CustomerInfo;
        delivery: DeliveryInfo;
        card: CardSummary;
        installments: number;
      }>,
    ) {
      Object.assign(state, action.payload);
      // Nueva tarjeta = nuevo intento de pago.
      state.idempotencyKey = null;
      state.step = 'SUMMARY';
    },
    backToForm(state) {
      state.step = 'FORM';
    },
    setIdempotencyKey(state, action: PayloadAction<string>) {
      state.idempotencyKey = action.payload;
    },
    transactionUpdated(state, action: PayloadAction<Transaction>) {
      state.transaction = action.payload;
      state.step = 'STATUS';
    },
    cancelCheckout(state) {
      state.step = 'PRODUCT';
    },
    resetCheckout() {
      return initialCheckoutState;
    },
  },
});

export const {
  startCheckout,
  submitPaymentDetails,
  backToForm,
  setIdempotencyKey,
  transactionUpdated,
  cancelCheckout,
  resetCheckout,
} = checkoutSlice.actions;
export default checkoutSlice.reducer;
