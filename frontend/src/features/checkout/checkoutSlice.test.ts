import reducer, {
  backToForm,
  cancelCheckout,
  submitPaymentDetails,
  initialCheckoutState,
  resetCheckout,
  startCheckout,
} from './checkoutSlice';

describe('checkoutSlice', () => {
  it('startCheckout moves to the FORM step with the selected product', () => {
    const state = reducer(initialCheckoutState, startCheckout({ productId: 'p1', quantity: 2 }));
    expect(state).toMatchObject({ step: 'FORM', productId: 'p1', quantity: 2, transaction: null });
  });

  it.each([
    [0, 1],
    [99, 5],
    [2.7, 2],
  ])('clamps quantity %p to %p', (input, expected) => {
    const state = reducer(initialCheckoutState, startCheckout({ productId: 'p1', quantity: input }));
    expect(state.quantity).toBe(expected);
  });

  it('cancelCheckout goes back to the product page', () => {
    const inForm = reducer(initialCheckoutState, startCheckout({ productId: 'p1', quantity: 1 }));
    expect(reducer(inForm, cancelCheckout()).step).toBe('PRODUCT');
  });

  it('resetCheckout clears everything', () => {
    const inForm = reducer(initialCheckoutState, startCheckout({ productId: 'p1', quantity: 3 }));
    expect(reducer(inForm, resetCheckout())).toEqual(initialCheckoutState);
  });

  it('submitPaymentDetails stores non-sensitive data and moves to SUMMARY', () => {
    const details = {
      customer: { fullName: 'Ana', email: 'a@a.co', phone: '3001234567' },
      delivery: { address: 'Calle 1', city: 'Cali', region: 'Valle', postalCode: '760001' },
      card: { brand: 'VISA' as const, last4: '4242', holder: 'Ana' },
      installments: 2,
    };
    const state = reducer(initialCheckoutState, submitPaymentDetails(details));
    expect(state).toMatchObject({ ...details, step: 'SUMMARY' });
    expect(reducer(state, backToForm()).step).toBe('FORM');
  });
});
