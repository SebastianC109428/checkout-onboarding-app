import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildTypeOrmOptions } from './infrastructure/persistence/typeorm.config';
import { ProductsModule } from './interfaces/http/products/products.module';
import { CheckoutModule } from './interfaces/http/checkout/checkout.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: buildTypeOrmOptions,
    }),
    ProductsModule,
    CheckoutModule,
  ],
})
export class AppModule {}
