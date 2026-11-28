import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { GetProductsUseCase } from '../../../application/use-cases/get-products.use-case';
import { GetProductByIdUseCase } from '../../../application/use-cases/get-product-by-id.use-case';
import { unwrapOrThrow } from '../errors/domain-error.mapper';
import { ProductResponse } from './product.response';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly getProducts: GetProductsUseCase,
    private readonly getProductById: GetProductByIdUseCase,
  ) {}

  @Get()
  @ApiOkResponse({ type: ProductResponse, isArray: true })
  async findAll(): Promise<ProductResponse[]> {
    const products = await unwrapOrThrow(this.getProducts.execute());
    return products.map((p) => ProductResponse.fromDomain(p));
  }

  @Get(':id')
  @ApiOkResponse({ type: ProductResponse })
  @ApiNotFoundResponse({ description: 'Product not found' })
  async findOne(@Param('id', new ParseUUIDPipe()) id: string): Promise<ProductResponse> {
    const product = await unwrapOrThrow(this.getProductById.execute(id));
    return ProductResponse.fromDomain(product);
  }
}
