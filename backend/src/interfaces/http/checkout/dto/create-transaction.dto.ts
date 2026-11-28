import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { MAX_UNITS_PER_ORDER } from '../../../../application/use-cases/create-transaction.use-case';

export class CustomerDto {
  @ApiProperty({ example: 'Ana Pérez' })
  @IsString()
  @Length(3, 120)
  fullName: string;

  @ApiProperty({ example: 'ana@mail.com' })
  @IsEmail()
  @Length(5, 160)
  email: string;

  @ApiProperty({ example: '3001234567', description: '7 a 15 dígitos, opcionalmente con +' })
  @Matches(/^\+?\d{7,15}$/, { message: 'phone must have 7 to 15 digits' })
  phone: string;
}

export class DeliveryDto {
  @ApiProperty({ example: 'Calle 10 # 20-30, Apto 401' })
  @IsString()
  @Length(5, 200)
  address: string;

  @ApiProperty({ example: 'Bogotá' })
  @IsString()
  @Length(2, 80)
  city: string;

  @ApiProperty({ example: 'Cundinamarca' })
  @IsString()
  @Length(2, 80)
  region: string;

  @ApiProperty({ example: '110111' })
  @Matches(/^\d{4,10}$/, { message: 'postalCode must have 4 to 10 digits' })
  postalCode: string;
}

export class PaymentDto {
  @ApiProperty({ example: 'tok_test_12345_ABCDEF', description: 'Token de la tarjeta (nunca el número)' })
  @IsString()
  @IsNotEmpty()
  @Length(1, 200)
  cardToken: string;

  @ApiProperty({ description: 'Token de aceptación de la política de privacidad' })
  @IsString()
  @IsNotEmpty()
  acceptanceToken: string;

  @ApiProperty({ description: 'Token de aceptación del tratamiento de datos personales' })
  @IsString()
  @IsNotEmpty()
  acceptPersonalAuth: string;

  @ApiProperty({ example: 1, minimum: 1, maximum: 36 })
  @IsInt()
  @Min(1)
  @Max(36)
  installments: number;
}

export class CreateTransactionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 1, minimum: 1, maximum: MAX_UNITS_PER_ORDER })
  @IsInt()
  @Min(1)
  @Max(MAX_UNITS_PER_ORDER)
  quantity: number;

  @ApiProperty({ type: CustomerDto })
  @ValidateNested()
  @Type(() => CustomerDto)
  customer: CustomerDto;

  @ApiProperty({ type: DeliveryDto })
  @ValidateNested()
  @Type(() => DeliveryDto)
  delivery: DeliveryDto;

  @ApiProperty({ type: PaymentDto })
  @ValidateNested()
  @Type(() => PaymentDto)
  payment: PaymentDto;
}
