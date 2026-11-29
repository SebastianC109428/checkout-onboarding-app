import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Ip,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { isUUID } from 'class-validator';
import { CreateTransactionUseCase } from '../../../application/use-cases/create-transaction.use-case';
import { GetTransactionUseCase } from '../../../application/use-cases/get-transaction.use-case';
import { unwrapOrThrow } from '../errors/domain-error.mapper';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { TransactionResponse } from './dto/responses';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly createTransaction: CreateTransactionUseCase,
    private readonly getTransaction: GetTransactionUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'UUID generado por el cliente. Reintentos con la misma llave no cobran dos veces.',
  })
  @ApiCreatedResponse({ type: TransactionResponse })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiNotFoundResponse({ description: 'Producto no existe' })
  @ApiConflictResponse({ description: 'Stock insuficiente' })
  @ApiBadGatewayResponse({ description: 'Error de la pasarela de pagos' })
  async create(
    @Body() dto: CreateTransactionDto,
    @Ip() ip: string,
    @Headers('idempotency-key') idempotencyKey?: string,
  ): Promise<TransactionResponse> {
    if (idempotencyKey !== undefined && !isUUID(idempotencyKey)) {
      throw new BadRequestException('Idempotency-Key must be a UUID');
    }
    const details = await unwrapOrThrow(
      this.createTransaction.execute({
        productId: dto.productId,
        quantity: dto.quantity,
        customer: dto.customer,
        delivery: dto.delivery,
        payment: dto.payment,
        customerIp: normalizeIp(ip),
        idempotencyKey,
      }),
    );
    return TransactionResponse.fromDetails(details);
  }

  @Get(':id')
  @ApiOkResponse({ type: TransactionResponse })
  @ApiNotFoundResponse({ description: 'Transacción no existe' })
  async findOne(@Param('id', new ParseUUIDPipe()) id: string): Promise<TransactionResponse> {
    return TransactionResponse.fromDetails(await unwrapOrThrow(this.getTransaction.execute(id)));
  }
}

/** Express entrega IPv4 como "::ffff:1.2.3.4"; la pasarela espera "1.2.3.4". */
export const normalizeIp = (ip?: string): string | undefined =>
  ip ? ip.replace(/^::ffff:/, '') : undefined;
