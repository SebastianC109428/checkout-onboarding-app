const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

/** 18_990_000 centavos → "$ 189.900" */
export const formatCOP = (amountInCents: number): string =>
  copFormatter.format(Math.round(amountInCents / 100));
