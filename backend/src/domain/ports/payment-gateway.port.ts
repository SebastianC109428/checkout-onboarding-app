import { ResultAsync } from 'neverthrow';
import { TransactionStatus } from '../entities/transaction';
import { DomainError } from '../errors';

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface ChargeRequest {
  reference: string;
  amountInCents: number;
  currency: 'COP';
  customerEmail: string;
  /** Token de la tarjeta generado en el frontend (nunca recibimos el número). */
  cardToken: string;
  /** Token de aceptación de la política de privacidad. */
  acceptanceToken: string;
  /** Token de aceptación del tratamiento de datos personales. */
  acceptPersonalAuth: string;
  installments: number;
  customerIp?: string;
}

export interface ChargeResult {
  gatewayTransactionId: string;
  status: TransactionStatus;
}

export interface PaymentGatewayPort {
  charge(request: ChargeRequest): ResultAsync<ChargeResult, DomainError>;
  getStatus(gatewayTransactionId: string): ResultAsync<ChargeResult, DomainError>;
}
