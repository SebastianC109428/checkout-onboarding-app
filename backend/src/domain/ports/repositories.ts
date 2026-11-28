import { ResultAsync } from 'neverthrow';
import { Product } from '../entities/product';
import { Customer } from '../entities/customer';
import { Transaction } from '../entities/transaction';
import { Delivery } from '../entities/delivery';
import { DomainError } from '../errors';

export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY');
export const CUSTOMER_REPOSITORY = Symbol('CUSTOMER_REPOSITORY');
export const TRANSACTION_REPOSITORY = Symbol('TRANSACTION_REPOSITORY');
export const DELIVERY_REPOSITORY = Symbol('DELIVERY_REPOSITORY');

export interface ProductRepository {
  findAll(): ResultAsync<Product[], DomainError>;
  findById(id: string): ResultAsync<Product | null, DomainError>;
  /** Resta stock de forma atómica; devuelve false si no había suficiente. */
  decrementStock(id: string, quantity: number): ResultAsync<boolean, DomainError>;
}

export interface CustomerRepository {
  findById(id: string): ResultAsync<Customer | null, DomainError>;
  upsertByEmail(data: Omit<Customer, 'id' | 'createdAt'>): ResultAsync<Customer, DomainError>;
}

export interface TransactionRepository {
  create(data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): ResultAsync<Transaction, DomainError>;
  findById(id: string): ResultAsync<Transaction | null, DomainError>;
  update(id: string, changes: Partial<Transaction>): ResultAsync<Transaction, DomainError>;
}

export interface DeliveryRepository {
  create(data: Omit<Delivery, 'id' | 'createdAt'>): ResultAsync<Delivery, DomainError>;
  findById(id: string): ResultAsync<Delivery | null, DomainError>;
  findByTransactionId(transactionId: string): ResultAsync<Delivery | null, DomainError>;
  update(id: string, changes: Partial<Delivery>): ResultAsync<Delivery, DomainError>;
}
