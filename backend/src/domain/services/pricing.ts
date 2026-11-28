export interface Fees {
  baseFeeInCents: number;
  deliveryFeeInCents: number;
}

export interface Amounts {
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalAmountInCents: number;
}

/** Total = precio x cantidad + tarifa base + envío. Todo en centavos (enteros). */
export const calculateAmounts = (
  unitPriceInCents: number,
  quantity: number,
  fees: Fees,
): Amounts => {
  const productAmountInCents = unitPriceInCents * quantity;
  return {
    productAmountInCents,
    baseFeeInCents: fees.baseFeeInCents,
    deliveryFeeInCents: fees.deliveryFeeInCents,
    totalAmountInCents: productAmountInCents + fees.baseFeeInCents + fees.deliveryFeeInCents,
  };
};
