import { ResultAsync } from 'neverthrow';
import { TransactionStatus } from '../entities/transaction';
import { DomainError } from '../errors';

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface ChargeRequest {
  reference: string;
  amountInCents: number;
  currency: 'COP';
  customerEmail: string;
  cardToken: string;
  acceptanceToken: string;
  installments: number;
}

export interface ChargeResult {
  gatewayTransactionId: string;
  status: TransactionStatus;
}

export interface PaymentGatewayPort {
  charge(request: ChargeRequest): ResultAsync<ChargeResult, DomainError>;
  getStatus(gatewayTransactionId: string): ResultAsync<ChargeResult, DomainError>;
}
