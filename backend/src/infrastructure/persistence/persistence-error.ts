import { DomainError } from '../../domain/errors';

export const toPersistenceError = (error: unknown): DomainError => ({
  type: 'PERSISTENCE_ERROR',
  message: error instanceof Error ? error.message : 'Unknown persistence error',
});
