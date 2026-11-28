import { Customer } from '../domain/entities/customer';
import { Delivery, DeliveryStatus } from '../domain/entities/delivery';
import { Product } from '../domain/entities/product';
import { Transaction, TransactionStatus } from '../domain/entities/transaction';
import { PaymentGatewayPort } from '../domain/ports/payment-gateway.port';
import {
  CustomerRepository,
  DeliveryRepository,
  ProductRepository,
  TransactionRepository,
} from '../domain/ports/repositories';

export const aProduct = (overrides: Partial<Product> = {}): Product => ({
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Producto',
  description: 'Desc',
  imageUrl: 'http://img',
  priceInCents: 10_000,
  stock: 5,
  ...overrides,
});

export const aCustomer = (overrides: Partial<Customer> = {}): Customer => ({
  id: '22222222-2222-4222-8222-222222222222',
  fullName: 'Ana Pérez',
  email: 'ana@mail.com',
  phone: '3001234567',
  createdAt: new Date('2026-01-01'),
  ...overrides,
});

export const aTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: '33333333-3333-4333-8333-333333333333',
  reference: 'REF-1',
  productId: aProduct().id,
  customerId: aCustomer().id,
  quantity: 2,
  productAmountInCents: 20_000,
  baseFeeInCents: 1_000,
  deliveryFeeInCents: 2_000,
  totalAmountInCents: 23_000,
  currency: 'COP',
  status: TransactionStatus.PENDING,
  gatewayTransactionId: null,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
  ...overrides,
});

export const aDelivery = (overrides: Partial<Delivery> = {}): Delivery => ({
  id: '44444444-4444-4444-8444-444444444444',
  transactionId: aTransaction().id,
  customerId: aCustomer().id,
  address: 'Calle 1 # 2-3',
  city: 'Bogotá',
  region: 'Cundinamarca',
  postalCode: '110111',
  status: DeliveryStatus.PENDING,
  createdAt: new Date('2026-01-01'),
  ...overrides,
});

type Mocked<T> = { [K in keyof T]: jest.Mock };

export const mockProductRepo = (): Mocked<ProductRepository> => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  decrementStock: jest.fn(),
});

export const mockCustomerRepo = (): Mocked<CustomerRepository> => ({
  findById: jest.fn(),
  upsertByEmail: jest.fn(),
});

export const mockTransactionRepo = (): Mocked<TransactionRepository> => ({
  create: jest.fn(),
  findById: jest.fn(),
  findByReference: jest.fn(),
  update: jest.fn(),
  transitionFromPending: jest.fn(),
});

export const mockDeliveryRepo = (): Mocked<DeliveryRepository> => ({
  create: jest.fn(),
  findById: jest.fn(),
  findByTransactionId: jest.fn(),
  update: jest.fn(),
});

export const mockGateway = (): Mocked<PaymentGatewayPort> => ({
  charge: jest.fn(),
  getStatus: jest.fn(),
});
