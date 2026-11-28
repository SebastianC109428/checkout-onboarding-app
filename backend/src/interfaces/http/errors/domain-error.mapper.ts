import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ResultAsync } from 'neverthrow';
import { DomainError } from '../../../domain/errors';

/** Traduce errores de dominio a respuestas HTTP. Nunca expone detalles internos (BD). */
export const toHttpException = (error: DomainError): HttpException => {
  switch (error.type) {
    case 'VALIDATION_ERROR':
      return new BadRequestException(error.message);
    case 'NOT_FOUND':
      return new NotFoundException(`${error.entity} ${error.id} not found`);
    case 'INSUFFICIENT_STOCK':
      return new ConflictException({
        message: 'Insufficient stock',
        productId: error.productId,
        available: error.available,
      });
    case 'PAYMENT_GATEWAY_ERROR':
      return new BadGatewayException('Payment provider error');
    case 'PERSISTENCE_ERROR':
    default:
      return new InternalServerErrorException('Unexpected error');
  }
};

/** Al final del "riel": devuelve el valor o lanza la excepción HTTP correspondiente. */
export const unwrapOrThrow = async <T>(result: ResultAsync<T, DomainError>): Promise<T> => {
  const resolved = await result;
  if (resolved.isErr()) throw toHttpException(resolved.error);
  return resolved.value;
};
