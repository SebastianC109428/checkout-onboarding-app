import { config } from '../appConfig';
import type { Fees, Product, Transaction } from '../types';
import { request } from './http';

export interface CreateTransactionPayload {
  productId: string;
  quantity: number;
  customer: { fullName: string; email: string; phone: string };
  delivery: { address: string; city: string; region: string; postalCode: string };
  payment: {
    cardToken: string;
    acceptanceToken: string;
    acceptPersonalAuth: string;
    installments: number;
  };
}

/** Cliente de la API de la tienda (backend propio). */
export const backendApi = {
  getProducts: () => request<Product[]>(`${config.apiUrl}/products`),

  getFees: () => request<Fees>(`${config.apiUrl}/checkout/fees`),

  createTransaction: (payload: CreateTransactionPayload, idempotencyKey: string) =>
    request<Transaction>(`${config.apiUrl}/transactions`, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Idempotency-Key': idempotencyKey },
    }),

  getTransaction: (id: string) =>
    request<Transaction>(`${config.apiUrl}/transactions/${encodeURIComponent(id)}`),
};
