import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { GetDeliveryUseCase } from '../../../application/use-cases/get-delivery.use-case';
import { unwrapOrThrow } from '../errors/domain-error.mapper';
import { DeliveryResponse } from './dto/responses';

@ApiTags('deliveries')
@Controller('deliveries')
export class DeliveriesController {
  constructor(private readonly getDelivery: GetDeliveryUseCase) {}

  @Get(':id')
  @ApiOkResponse({ type: DeliveryResponse })
  @ApiNotFoundResponse({ description: 'Entrega no existe' })
  async findOne(@Param('id', new ParseUUIDPipe()) id: string): Promise<DeliveryResponse> {
    return DeliveryResponse.fromDomain(await unwrapOrThrow(this.getDelivery.execute(id)));
  }
}
