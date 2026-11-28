import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TransactionDetails } from '../../../../application/transaction-details';
import { Customer } from '../../../../domain/entities/customer';
import { Delivery, DeliveryStatus } from '../../../../domain/entities/delivery';
import { TransactionStatus } from '../../../../domain/entities/transaction';
import { Fees } from '../../../../domain/services/pricing';

export class DeliveryResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ format: 'uuid' }) transactionId: string;
  @ApiProperty({ format: 'uuid' }) customerId: string;
  @ApiProperty() address: string;
  @ApiProperty() city: string;
  @ApiProperty() region: string;
  @ApiProperty() postalCode: string;
  @ApiProperty({ enum: DeliveryStatus }) status: DeliveryStatus;
  @ApiProperty() createdAt: Date;

  static fromDomain(d: Delivery): DeliveryResponse {
    return Object.assign(new DeliveryResponse(), d);
  }
}

export class TransactionResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() reference: string;
  @ApiProperty({ enum: TransactionStatus }) status: TransactionStatus;
  @ApiProperty({ format: 'uuid' }) productId: string;
  @ApiProperty({ format: 'uuid' }) customerId: string;
  @ApiProperty() quantity: number;
  @ApiProperty() productAmountInCents: number;
  @ApiProperty() baseFeeInCents: number;
  @ApiProperty() deliveryFeeInCents: number;
  @ApiProperty() totalAmountInCents: number;
  @ApiProperty({ example: 'COP' }) currency: string;
  @ApiPropertyOptional({ nullable: true }) gatewayTransactionId: string | null;
  @ApiPropertyOptional({ type: DeliveryResponse, nullable: true }) delivery: DeliveryResponse | null;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;

  static fromDetails({ transaction, delivery }: TransactionDetails): TransactionResponse {
    return Object.assign(new TransactionResponse(), transaction, {
      delivery: delivery ? DeliveryResponse.fromDomain(delivery) : null,
    });
  }
}

export class CustomerResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() fullName: string;
  @ApiProperty() email: string;
  @ApiProperty() phone: string;
  @ApiProperty() createdAt: Date;

  static fromDomain(c: Customer): CustomerResponse {
    return Object.assign(new CustomerResponse(), c);
  }
}

export class FeesResponse {
  @ApiProperty({ example: 300000 }) baseFeeInCents: number;
  @ApiProperty({ example: 1000000 }) deliveryFeeInCents: number;
  @ApiProperty({ example: 'COP' }) currency: string;

  static fromFees(fees: Fees): FeesResponse {
    return Object.assign(new FeesResponse(), fees, { currency: 'COP' });
  }
}
