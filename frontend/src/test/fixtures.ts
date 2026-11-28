import type { CheckoutFormValues } from '../features/checkout/checkoutForm';

export const validFormValues: CheckoutFormValues = {
  cardNumber: '4242 4242 4242 4242',
  cardHolder: 'Ana Perez',
  expiry: '12/29',
  cvc: '123',
  installments: 1,
  fullName: 'Ana Pérez',
  email: 'ana@mail.com',
  phone: '300 123 4567',
  address: 'Calle 10 # 20-30',
  city: 'Bogotá',
  region: 'Cundinamarca',
  postalCode: '110111',
  acceptPolicy: true,
  acceptPersonalData: true,
};
