/** Variables de entorno de Vite. En tests se reemplaza por src/test/appConfig.mock.ts. */
export const config = {
  apiUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api',
  paymentApiUrl: import.meta.env.VITE_PAYMENT_API_URL ?? '',
  paymentPublicKey: import.meta.env.VITE_PAYMENT_PUBLIC_KEY ?? '',
};
