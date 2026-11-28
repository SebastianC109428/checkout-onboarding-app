import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PAYMENT_GATEWAY } from '../../domain/ports/payment-gateway.port';
import { HttpPaymentGatewayAdapter } from './http-payment-gateway.adapter';

@Module({
  providers: [
    {
      provide: PAYMENT_GATEWAY,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new HttpPaymentGatewayAdapter({
          baseUrl: config.getOrThrow<string>('PAYMENT_API_URL'),
          privateKey: config.getOrThrow<string>('PAYMENT_PRIVATE_KEY'),
          integritySecret: config.getOrThrow<string>('PAYMENT_INTEGRITY_SECRET'),
        }),
    },
  ],
  exports: [PAYMENT_GATEWAY],
})
export class PaymentGatewayModule {}
