import { calculateAmounts } from './pricing';

describe('calculateAmounts', () => {
  it('adds product amount, base fee and delivery fee', () => {
    expect(
      calculateAmounts(18_990_000, 2, { baseFeeInCents: 300_000, deliveryFeeInCents: 1_000_000 }),
    ).toEqual({
      productAmountInCents: 37_980_000,
      baseFeeInCents: 300_000,
      deliveryFeeInCents: 1_000_000,
      totalAmountInCents: 39_280_000,
    });
  });
});
