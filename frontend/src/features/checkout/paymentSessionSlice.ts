import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { paymentGatewayApi, type Acceptance } from '../../api/paymentGateway';
import { last4, onlyDigits, detectBrand, parseExpiry } from '../../utils/card';
import type { CheckoutFormValues } from './checkoutForm';
import { submitPaymentDetails } from './checkoutSlice';
import { payTransaction } from './transactionThunks';

/**
 * Datos de pago de la sesión actual. Este slice NO se guarda en localStorage:
 * el token de la tarjeta y los tokens de aceptación solo viven en memoria.
 */
export interface PaymentSessionState {
  acceptance: Acceptance | null;
  acceptanceStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  cardToken: string | null;
  tokenizing: boolean;
  error: string | null;
  paying: boolean;
  payError: string | null;
}

export const initialPaymentSessionState: PaymentSessionState = {
  acceptance: null,
  acceptanceStatus: 'idle',
  cardToken: null,
  tokenizing: false,
  error: null,
  paying: false,
  payError: null,
};

export const fetchAcceptance = createAsyncThunk('paymentSession/fetchAcceptance', () =>
  paymentGatewayApi.getAcceptance(),
);

/**
 * Tokeniza la tarjeta en la pasarela y avanza al resumen. El número completo y
 * el CVC solo se usan aquí y nunca llegan al store.
 */
export const preparePayment = createAsyncThunk(
  'paymentSession/preparePayment',
  async (values: CheckoutFormValues, { dispatch }) => {
    const expiry = parseExpiry(values.expiry);
    const brand = detectBrand(values.cardNumber);
    if (!expiry || !brand) throw new Error('Datos de tarjeta inválidos');

    const token = await paymentGatewayApi.tokenizeCard({
      number: onlyDigits(values.cardNumber),
      cvc: values.cvc,
      expMonth: expiry.month,
      expYear: expiry.year,
      holder: values.cardHolder.trim(),
    });

    dispatch(
      submitPaymentDetails({
        customer: {
          fullName: values.fullName.trim(),
          email: values.email.trim().toLowerCase(),
          phone: values.phone.replace(/\s/g, ''),
        },
        delivery: {
          address: values.address.trim(),
          city: values.city.trim(),
          region: values.region.trim(),
          postalCode: values.postalCode.trim(),
        },
        card: { brand, last4: last4(values.cardNumber), holder: values.cardHolder.trim() },
        installments: values.installments,
      }),
    );
    return token;
  },
);

const paymentSessionSlice = createSlice({
  name: 'paymentSession',
  initialState: initialPaymentSessionState,
  reducers: {
    clearPaymentSession: () => initialPaymentSessionState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAcceptance.pending, (state) => {
        state.acceptanceStatus = 'loading';
      })
      .addCase(fetchAcceptance.fulfilled, (state, action) => {
        state.acceptanceStatus = 'succeeded';
        state.acceptance = action.payload;
      })
      .addCase(fetchAcceptance.rejected, (state) => {
        state.acceptanceStatus = 'failed';
      })
      .addCase(preparePayment.pending, (state) => {
        state.tokenizing = true;
        state.error = null;
      })
      .addCase(preparePayment.fulfilled, (state, action) => {
        state.tokenizing = false;
        state.cardToken = action.payload;
      })
      .addCase(payTransaction.pending, (state) => {
        state.paying = true;
        state.payError = null;
      })
      .addCase(payTransaction.fulfilled, (state) => {
        state.paying = false;
        // El token de tarjeta es de un solo uso.
        state.cardToken = null;
      })
      .addCase(payTransaction.rejected, (state, action) => {
        state.paying = false;
        state.payError = action.payload ?? 'No pudimos procesar el pago.';
      })
      .addCase(preparePayment.rejected, (state) => {
        state.tokenizing = false;
        state.cardToken = null;
        state.error =
          'No pudimos validar tu tarjeta con la pasarela. Revisa los datos e inténtalo de nuevo.';
      });
  },
});

export const { clearPaymentSession } = paymentSessionSlice.actions;
export default paymentSessionSlice.reducer;
