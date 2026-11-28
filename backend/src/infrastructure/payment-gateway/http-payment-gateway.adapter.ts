import { createHash } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { ResultAsync } from 'neverthrow';
import { TransactionStatus } from '../../domain/entities/transaction';
import { DomainError } from '../../domain/errors';
import {
  ChargeRequest,
  ChargeResult,
  PaymentGatewayPort,
} from '../../domain/ports/payment-gateway.port';

export interface PaymentGatewayConfig {
  baseUrl: string;
  privateKey: string;
  integritySecret: string;
  timeoutMs?: number;
}

interface GatewayTransactionResponse {
  data: { id: string; status: string };
}

const KNOWN_STATUSES = new Set<string>(Object.values(TransactionStatus));

export const toTransactionStatus = (status: string): TransactionStatus =>
  KNOWN_STATUSES.has(status) ? (status as TransactionStatus) : TransactionStatus.PENDING;

/** Firma de integridad: SHA-256(referencia + monto en centavos + moneda + secreto). */
export const buildIntegritySignature = (
  reference: string,
  amountInCents: number,
  currency: string,
  integritySecret: string,
): string =>
  createHash('sha256')
    .update(`${reference}${amountInCents}${currency}${integritySecret}`)
    .digest('hex');

class GatewayHttpError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`Payment gateway responded ${status}`);
  }
}

/** Adaptador HTTP de la pasarela de pagos (implementa el puerto PaymentGatewayPort). */
export class HttpPaymentGatewayAdapter implements PaymentGatewayPort {
  private readonly logger = new Logger(HttpPaymentGatewayAdapter.name);

  constructor(
    private readonly config: PaymentGatewayConfig,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  charge(request: ChargeRequest): ResultAsync<ChargeResult, DomainError> {
    const body = {
      acceptance_token: request.acceptanceToken,
      accept_personal_auth: request.acceptPersonalAuth,
      amount_in_cents: request.amountInCents,
      currency: request.currency,
      signature: buildIntegritySignature(
        request.reference,
        request.amountInCents,
        request.currency,
        this.config.integritySecret,
      ),
      customer_email: request.customerEmail,
      reference: request.reference,
      payment_method: {
        type: 'CARD',
        token: request.cardToken,
        installments: request.installments,
      },
      ...(request.customerIp ? { ip: request.customerIp } : {}),
    };

    return this.request('POST', '/transactions', body).map(toChargeResult);
  }

  getStatus(gatewayTransactionId: string): ResultAsync<ChargeResult, DomainError> {
    return this.request('GET', `/transactions/${encodeURIComponent(gatewayTransactionId)}`).map(
      toChargeResult,
    );
  }

  private request(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
  ): ResultAsync<GatewayTransactionResponse, DomainError> {
    return ResultAsync.fromPromise(
      (async () => {
        const response = await this.fetchFn(`${this.config.baseUrl}${path}`, {
          method,
          headers: {
            Authorization: `Bearer ${this.config.privateKey}`,
            'Content-Type': 'application/json',
          },
          body: body ? JSON.stringify(body) : undefined,
          signal: AbortSignal.timeout(this.config.timeoutMs ?? 10_000),
        });
        const json: unknown = await response.json().catch(() => null);
        if (!response.ok) throw new GatewayHttpError(response.status, json);
        return json as GatewayTransactionResponse;
      })(),
      (error): DomainError => {
        // Se registra el error de la pasarela sin datos sensibles (nunca hay datos de tarjeta aquí).
        if (error instanceof GatewayHttpError) {
          this.logger.warn(`${method} ${path} -> ${error.status} ${JSON.stringify(error.body)}`);
        } else {
          this.logger.warn(`${method} ${path} failed: ${String(error)}`);
        }
        return {
          type: 'PAYMENT_GATEWAY_ERROR',
          message: error instanceof Error ? error.message : 'Unknown payment gateway error',
        };
      },
    );
  }
}

const toChargeResult = (response: GatewayTransactionResponse): ChargeResult => ({
  gatewayTransactionId: response.data.id,
  status: toTransactionStatus(response.data.status),
});
