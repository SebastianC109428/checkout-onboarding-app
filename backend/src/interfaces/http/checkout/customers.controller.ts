import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { GetCustomerUseCase } from '../../../application/use-cases/get-customer.use-case';
import { unwrapOrThrow } from '../errors/domain-error.mapper';
import { CustomerResponse } from './dto/responses';

@ApiTags('customers')
@Controller('customers')
export class CustomersController {
  constructor(private readonly getCustomer: GetCustomerUseCase) {}

  @Get(':id')
  @ApiOkResponse({ type: CustomerResponse })
  @ApiNotFoundResponse({ description: 'Cliente no existe' })
  async findOne(@Param('id', new ParseUUIDPipe()) id: string): Promise<CustomerResponse> {
    return CustomerResponse.fromDomain(await unwrapOrThrow(this.getCustomer.execute(id)));
  }
}
