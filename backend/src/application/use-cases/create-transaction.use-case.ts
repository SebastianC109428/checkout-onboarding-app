import { randomUUID } from 'node:crypto';
import { err, errAsync, ok, okAsync, Result, ResultAsync } from 'neverthrow';
import { Customer } from '../../domain/entities/customer';
import { Delivery, DeliveryStatus } from '../../domain/entities/delivery';
import { Product } from '../../domain/entities/product';
import { Transaction, TransactionStatus } from '../../domain/entities/transaction';
import { DomainError } from '../../domain/errors';
import { PaymentGatewayPort } from '../../domain/ports/payment-gateway.port';
import {
  CustomerRepository,
  DeliveryRepository,
  ProductRepository,
  TransactionRepository,
} from '../../domain/ports/repositories';
import { calculateAmounts, Fees } from '../../domain/services/pricing';
import { TransactionFinalizer } from '../services/transaction-finalizer';
import { TransactionDetails } from '../transaction-details';

export const MAX_UNITS_PER_ORDER = 5;

export interface CreateTransactionInput {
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
  customerIp?: string;
  /** Si el cliente reintenta con la misma llave, se devuelve la transacción existente. */
  idempotencyKey?: string;
}

export interface CreateTransactionDeps {
  products: ProductRepository;
  customers: CustomerRepository;
  transactions: TransactionRepository;
  deliveries: DeliveryRepository;
  gateway: PaymentGatewayPort;
  finalizer: TransactionFinalizer;
  fees: Fees;
  generateReference?: () => string;
}

interface Context {
  input: CreateTransactionInput;
  product: Product;
  customer: Customer;
  transaction: Transaction;
  delivery: Delivery;
}

/**
 * Flujo (Railway Oriented Programming): cada paso devuelve Ok o Err; el primer
 * Err corta el riel y se propaga hasta el controller.
 *
 * validar → producto existe → hay stock → guardar cliente → crear transacción
 * PENDING → crear entrega → cobrar en la pasarela → aplicar resultado
 */
export class CreateTransactionUseCase {
  private readonly generateReference: () => string;

  constructor(private readonly deps: CreateTransactionDeps) {
    this.generateReference = deps.generateReference ?? (() => randomUUID());
  }

  execute(input: CreateTransactionInput): ResultAsync<TransactionDetails, DomainError> {
    return this.findExisting(input.idempotencyKey).andThen((existing) =>
      existing ? this.deps.finalizer.withDelivery(existing) : this.createNew(input),
    );
  }

  private findExisting(key?: string): ResultAsync<Transaction | null, DomainError> {
    return key ? this.deps.transactions.findByReference(key) : okAsync(null);
  }

  private createNew(input: CreateTransactionInput): ResultAsync<TransactionDetails, DomainError> {
    return validateQuantity(input.quantity)
      .asyncAndThen(() => this.deps.products.findById(input.productId))
      .andThen((product) => ensureFound(product, input.productId))
      .andThen((product) => ensureStock(product, input.quantity))
      .andThen((product) =>
        this.deps.customers.upsertByEmail(input.customer).map((customer) => ({ product, customer })),
      )
      .andThen(({ product, customer }) =>
        this.createPendingTransaction(input, product, customer).map((transaction) => ({
          product,
          customer,
          transaction,
        })),
      )
      .andThen((ctx) =>
        this.deps.deliveries
          .create({
            transactionId: ctx.transaction.id,
            customerId: ctx.customer.id,
            ...input.delivery,
            status: DeliveryStatus.PENDING,
          })
          .map((delivery): Context => ({ ...ctx, input, delivery })),
      )
      .andThen((ctx) => this.charge(ctx));
  }

  private createPendingTransaction(
    input: CreateTransactionInput,
    product: Product,
    customer: Customer,
  ): ResultAsync<Transaction, DomainError> {
    const amounts = calculateAmounts(product.priceInCents, input.quantity, this.deps.fees);
    return this.deps.transactions.create({
      reference: input.idempotencyKey ?? this.generateReference(),
      productId: product.id,
      customerId: customer.id,
      quantity: input.quantity,
      ...amounts,
      currency: 'COP',
      status: TransactionStatus.PENDING,
      gatewayTransactionId: null,
    });
  }

  /** Si la pasarela falla, la transacción queda en ERROR (no se pierde el registro). */
  private charge(ctx: Context): ResultAsync<TransactionDetails, DomainError> {
    const { input, transaction, customer } = ctx;
    return this.deps.gateway
      .charge({
        reference: transaction.reference,
        amountInCents: transaction.totalAmountInCents,
        currency: transaction.currency,
        customerEmail: customer.email,
        cardToken: input.payment.cardToken,
        acceptanceToken: input.payment.acceptanceToken,
        acceptPersonalAuth: input.payment.acceptPersonalAuth,
        installments: input.payment.installments,
        customerIp: input.customerIp,
      })
      .andThen((result) =>
        this.deps.finalizer.apply(transaction, result.status, result.gatewayTransactionId),
      )
      .orElse((error) =>
        error.type === 'PAYMENT_GATEWAY_ERROR'
          ? this.deps.finalizer.apply(transaction, TransactionStatus.ERROR, null)
          : errAsync<TransactionDetails, DomainError>(error),
      );
  }
}

const validateQuantity = (quantity: number): Result<number, DomainError> =>
  Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_UNITS_PER_ORDER
    ? ok(quantity)
    : err({
        type: 'VALIDATION_ERROR',
        message: `quantity must be an integer between 1 and ${MAX_UNITS_PER_ORDER}`,
      });

const ensureFound = (product: Product | null, id: string): Result<Product, DomainError> =>
  product ? ok(product) : err({ type: 'NOT_FOUND', entity: 'Product', id });

const ensureStock = (product: Product, quantity: number): Result<Product, DomainError> =>
  product.stock >= quantity
    ? ok(product)
    : err({ type: 'INSUFFICIENT_STOCK', productId: product.id, available: product.stock });
