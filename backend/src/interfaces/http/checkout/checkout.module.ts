import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PersistenceModule } from '../../../infrastructure/persistence/persistence.module';
import { PaymentGatewayModule } from '../../../infrastructure/payment-gateway/payment-gateway.module';
import {
  CUSTOMER_REPOSITORY,
  CustomerRepository,
  DELIVERY_REPOSITORY,
  DeliveryRepository,
  PRODUCT_REPOSITORY,
  ProductRepository,
  TRANSACTION_REPOSITORY,
  TransactionRepository,
} from '../../../domain/ports/repositories';
import { PAYMENT_GATEWAY, PaymentGatewayPort } from '../../../domain/ports/payment-gateway.port';
import { Fees } from '../../../domain/services/pricing';
import { TransactionFinalizer } from '../../../application/services/transaction-finalizer';
import { CreateTransactionUseCase } from '../../../application/use-cases/create-transaction.use-case';
import { GetTransactionUseCase } from '../../../application/use-cases/get-transaction.use-case';
import { GetCustomerUseCase } from '../../../application/use-cases/get-customer.use-case';
import { GetDeliveryUseCase } from '../../../application/use-cases/get-delivery.use-case';
import { TransactionsController } from './transactions.controller';
import { CustomersController } from './customers.controller';
import { DeliveriesController } from './deliveries.controller';
import { FEES, FeesController } from './fees.controller';

@Module({
  imports: [PersistenceModule, PaymentGatewayModule],
  controllers: [TransactionsController, CustomersController, DeliveriesController, FeesController],
  providers: [
    {
      provide: FEES,
      inject: [ConfigService],
      useFactory: (config: ConfigService): Fees => ({
        baseFeeInCents: Number(config.get('BASE_FEE_IN_CENTS', '300000')),
        deliveryFeeInCents: Number(config.get('DELIVERY_FEE_IN_CENTS', '1000000')),
      }),
    },
    {
      provide: TransactionFinalizer,
      inject: [PRODUCT_REPOSITORY, TRANSACTION_REPOSITORY, DELIVERY_REPOSITORY],
      useFactory: (p: ProductRepository, t: TransactionRepository, d: DeliveryRepository) =>
        new TransactionFinalizer(p, t, d),
    },
    {
      provide: CreateTransactionUseCase,
      inject: [
        PRODUCT_REPOSITORY,
        CUSTOMER_REPOSITORY,
        TRANSACTION_REPOSITORY,
        DELIVERY_REPOSITORY,
        PAYMENT_GATEWAY,
        TransactionFinalizer,
        FEES,
      ],
      useFactory: (
        products: ProductRepository,
        customers: CustomerRepository,
        transactions: TransactionRepository,
        deliveries: DeliveryRepository,
        gateway: PaymentGatewayPort,
        finalizer: TransactionFinalizer,
        fees: Fees,
      ) =>
        new CreateTransactionUseCase({
          products,
          customers,
          transactions,
          deliveries,
          gateway,
          finalizer,
          fees,
        }),
    },
    {
      provide: GetTransactionUseCase,
      inject: [TRANSACTION_REPOSITORY, PAYMENT_GATEWAY, TransactionFinalizer],
      useFactory: (t: TransactionRepository, g: PaymentGatewayPort, f: TransactionFinalizer) =>
        new GetTransactionUseCase(t, g, f),
    },
    {
      provide: GetCustomerUseCase,
      inject: [CUSTOMER_REPOSITORY],
      useFactory: (c: CustomerRepository) => new GetCustomerUseCase(c),
    },
    {
      provide: GetDeliveryUseCase,
      inject: [DELIVERY_REPOSITORY],
      useFactory: (d: DeliveryRepository) => new GetDeliveryUseCase(d),
    },
  ],
})
export class CheckoutModule {}
