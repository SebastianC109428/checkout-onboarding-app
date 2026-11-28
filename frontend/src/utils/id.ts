/** UUID v4 para la Idempotency-Key. Usa crypto.randomUUID cuando existe. */
export const newIdempotencyKey = (cryptoImpl: Partial<Crypto> | undefined = globalThis.crypto): string => {
  if (cryptoImpl?.randomUUID) return cryptoImpl.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
};
