import { Delivery } from '../domain/entities/delivery';
import { Transaction } from '../domain/entities/transaction';

export interface TransactionDetails {
  transaction: Transaction;
  delivery: Delivery | null;
}
