import { createAsyncThunk } from '@reduxjs/toolkit';
import { backendApi } from '../../api/backend';
import { ApiError } from '../../api/http';
import type { RootState } from '../../app/store';
import type { Transaction } from '../../types';
import { newIdempotencyKey } from '../../utils/id';
import { setIdempotencyKey, transactionUpdated } from './checkoutSlice';

const payErrorMessage = (error: unknown): string => {
  if (error instanceof ApiError) {
    if (error.status === 409) return 'Ya no hay unidades suficientes de este producto. Ajusta la cantidad.';
    if (error.status === 400) return 'Revisa tus datos de contacto y entrega e inténtalo de nuevo.';
    if (error.status === 0) return error.message;
  }
  if (error instanceof Error && error.message === 'MISSING_PAYMENT_DATA') {
    return 'Por seguridad, vuelve a ingresar los datos de tu tarjeta.';
  }
  return 'No pudimos procesar el pago. Inténtalo de nuevo en unos segundos.';
};

/**
 * Paso 5 del proceso: crea la transacción en el backend (que la registra en
 * PENDING, cobra en la pasarela y devuelve el resultado) y pasa a la pantalla
 * de estado.
 */
export const payTransaction = createAsyncThunk<Transaction, void, { state: RootState; rejectValue: string }>(
  'checkout/pay',
  async (_, { getState, dispatch, rejectWithValue }) => {
    try {
      const { checkout, paymentSession } = getState();
      const { cardToken, acceptance } = paymentSession;
      if (!cardToken || !acceptance || !checkout.productId || !checkout.customer || !checkout.delivery) {
        throw new Error('MISSING_PAYMENT_DATA');
      }

      let key = checkout.idempotencyKey;
      if (!key) {
        key = newIdempotencyKey();
        dispatch(setIdempotencyKey(key));
      }

      const transaction = await backendApi.createTransaction(
        {
          productId: checkout.productId,
          quantity: checkout.quantity,
          customer: checkout.customer,
          delivery: checkout.delivery,
          payment: {
            cardToken,
            acceptanceToken: acceptance.acceptanceToken,
            acceptPersonalAuth: acceptance.personalAuthToken,
            installments: checkout.installments,
          },
        },
        key,
      );
      dispatch(transactionUpdated(transaction));
      return transaction;
    } catch (error) {
      return rejectWithValue(payErrorMessage(error));
    }
  },
);

/** Consulta el estado de la transacción (el backend sincroniza con la pasarela). */
export const refreshTransaction = createAsyncThunk('checkout/refreshTransaction', async (id: string, { dispatch }) => {
  const transaction = await backendApi.getTransaction(id);
  dispatch(transactionUpdated(transaction));
  return transaction;
});
