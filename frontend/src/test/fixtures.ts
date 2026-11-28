import type { CheckoutFormValues } from '../features/checkout/checkoutForm';
import type { Transaction } from '../types';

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

export const aTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: 't1',
  reference: 'ref-123',
  status: 'APPROVED',
  productId: 'p1',
  quantity: 1,
  productAmountInCents: 18_990_000,
  baseFeeInCents: 300_000,
  deliveryFeeInCents: 1_000_000,
  totalAmountInCents: 20_290_000,
  currency: 'COP',
  delivery: {
    id: 'd1',
    address: 'Calle 10 # 20-30',
    city: 'Bogotá',
    region: 'Cundinamarca',
    postalCode: '110111',
    status: 'ASSIGNED',
  },
  ...overrides,
});

export const acceptance = {
  acceptanceToken: 'acc',
  policyUrl: 'http://policy.pdf',
  personalAuthToken: 'auth',
  personalDataUrl: 'http://data.pdf',
};

export const fees = { baseFeeInCents: 300_000, deliveryFeeInCents: 1_000_000, currency: 'COP' };

export const filledCheckout = {
  productId: 'p1',
  quantity: 1,
  customer: { fullName: 'Ana Pérez', email: 'ana@mail.com', phone: '3001234567' },
  delivery: { address: 'Calle 10 # 20-30', city: 'Bogotá', region: 'Cundinamarca', postalCode: '110111' },
  card: { brand: 'VISA' as const, last4: '4242', holder: 'Ana Perez' },
  installments: 1,
};
