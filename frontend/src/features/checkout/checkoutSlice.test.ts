import reducer, {
  cancelCheckout,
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
});
