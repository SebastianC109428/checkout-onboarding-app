import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  CUSTOMER_REPOSITORY,
  DELIVERY_REPOSITORY,
  PRODUCT_REPOSITORY,
  TRANSACTION_REPOSITORY,
} from '../../domain/ports/repositories';
import { ProductOrmEntity } from './entities/product.orm-entity';
import { CustomerOrmEntity } from './entities/customer.orm-entity';
import { TransactionOrmEntity } from './entities/transaction.orm-entity';
import { DeliveryOrmEntity } from './entities/delivery.orm-entity';
import { TypeOrmProductRepository } from './repositories/typeorm-product.repository';
import { TypeOrmCustomerRepository } from './repositories/typeorm-customer.repository';
import { TypeOrmTransactionRepository } from './repositories/typeorm-transaction.repository';
import { TypeOrmDeliveryRepository } from './repositories/typeorm-delivery.repository';
import { ProductSeeder } from './seed/product.seeder';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductOrmEntity,
      CustomerOrmEntity,
      TransactionOrmEntity,
      DeliveryOrmEntity,
    ]),
  ],
  providers: [
    ProductSeeder,
    { provide: PRODUCT_REPOSITORY, useClass: TypeOrmProductRepository },
    { provide: CUSTOMER_REPOSITORY, useClass: TypeOrmCustomerRepository },
    { provide: TRANSACTION_REPOSITORY, useClass: TypeOrmTransactionRepository },
    { provide: DELIVERY_REPOSITORY, useClass: TypeOrmDeliveryRepository },
  ],
  exports: [PRODUCT_REPOSITORY, CUSTOMER_REPOSITORY, TRANSACTION_REPOSITORY, DELIVERY_REPOSITORY],
})
export class PersistenceModule {}
