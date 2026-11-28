import { ApiProperty } from '@nestjs/swagger';
import { Product } from '../../../domain/entities/product';

export class ProductResponse {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Audífonos inalámbricos Pulse' })
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  imageUrl: string;

  @ApiProperty({ example: 18990000, description: 'Precio en centavos (COP)' })
  priceInCents: number;

  @ApiProperty({ example: 12, description: 'Unidades disponibles' })
  stock: number;

  static fromDomain(product: Product): ProductResponse {
    return Object.assign(new ProductResponse(), product);
  }
}
