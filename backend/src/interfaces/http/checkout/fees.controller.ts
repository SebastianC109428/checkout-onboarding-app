import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Fees } from '../../../domain/services/pricing';
import { FeesResponse } from './dto/responses';

export const FEES = Symbol('FEES');

/** Tarifas para que el frontend muestre el resumen antes de pagar. */
@ApiTags('checkout')
@Controller('checkout')
export class FeesController {
  constructor(@Inject(FEES) private readonly fees: Fees) {}

  @Get('fees')
  @ApiOkResponse({ type: FeesResponse })
  getFees(): FeesResponse {
    return FeesResponse.fromFees(this.fees);
  }
}
