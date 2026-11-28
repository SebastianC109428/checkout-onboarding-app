import { emptyFormValues, validateCheckoutForm } from './checkoutForm';
import { validFormValues } from '../../test/fixtures';



describe('validateCheckoutForm', () => {
  it('accepts valid values', () => {
    expect(validateCheckoutForm(validFormValues, new Date(2026, 10, 27))).toEqual({});
  });

  it('reports every missing field', () => {
    const errors = validateCheckoutForm(emptyFormValues);
    expect(Object.keys(errors).sort()).toEqual(
      [
        'cardNumber',
        'cardHolder',
        'expiry',
        'cvc',
        'fullName',
        'email',
        'phone',
        'address',
        'city',
        'region',
        'postalCode',
        'acceptPolicy',
        'acceptPersonalData',
      ].sort(),
    );
  });

  it('rejects an invalid email and phone', () => {
    const errors = validateCheckoutForm({ ...validFormValues, email: 'ana@', phone: '123' });
    expect(errors.email).toBeDefined();
    expect(errors.phone).toBeDefined();
  });
});
