export type DomainError =
  | { type: 'VALIDATION_ERROR'; message: string }
  | { type: 'NOT_FOUND'; entity: string; id: string }
  | { type: 'INSUFFICIENT_STOCK'; productId: string; available: number }
  | { type: 'PAYMENT_GATEWAY_ERROR'; message: string }
  | { type: 'PERSISTENCE_ERROR'; message: string };
