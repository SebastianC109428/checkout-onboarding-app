import {
  detectBrand,
  formatCardNumber,
  formatExpiry,
  isCardNumberValid,
  isCvcValid,
  isExpiryValid,
  isLuhnValid,
  last4,
  parseExpiry,
} from './card';

const NOW = new Date(2026, 10, 27); // 27 nov 2026

describe('card utils', () => {
  it.each([
    ['4242 4242 4242 4242', 'VISA'],
    ['5105105105105100', 'MASTERCARD'],
    ['2221000000000009', 'MASTERCARD'],
    ['2720990000000007', 'MASTERCARD'],
    ['378282246310005', null],
    ['222', null],
    ['', null],
  ])('detectBrand(%s) = %s', (number, brand) => {
    expect(detectBrand(number)).toBe(brand);
  });

  it('validates with Luhn', () => {
    expect(isLuhnValid('4242424242424242')).toBe(true);
    expect(isLuhnValid('4111111111111111')).toBe(true);
    expect(isLuhnValid('4242424242424241')).toBe(false);
    expect(isLuhnValid('')).toBe(false);
  });

  it.each([
    ['4242 4242 4242 4242', true],
    ['5105 1051 0510 5100', true],
    ['4242 4242 4242 4241', false],
    ['4242 4242 4242', false],
    ['3782 822463 10005', false],
    ['5105 1051 0510 51', false],
  ])('isCardNumberValid(%s) = %s', (number, valid) => {
    expect(isCardNumberValid(number)).toBe(valid);
  });

  it('formats the card number in groups of 4', () => {
    expect(formatCardNumber('4242a4242424242424242999')).toBe('4242 4242 4242 4242 424');
  });

  it('formats and parses the expiry date', () => {
    expect(formatExpiry('1')).toBe('1');
    expect(formatExpiry('1229')).toBe('12/29');
    expect(parseExpiry('12/29')).toEqual({ month: '12', year: '29' });
    expect(parseExpiry('1229')).toBeNull();
  });

  it.each([
    ['11/26', true],
    ['10/26', false],
    ['13/27', false],
    ['00/27', false],
    ['12/47', false],
    ['bad', false],
  ])('isExpiryValid(%s) = %s', (value, valid) => {
    expect(isExpiryValid(value, NOW)).toBe(valid);
  });

  it('uses the current date by default', () => {
    expect(isExpiryValid('01/20')).toBe(false);
  });

  it('validates the CVC and extracts the last 4 digits', () => {
    expect(isCvcValid('123')).toBe(true);
    expect(isCvcValid('12')).toBe(false);
    expect(last4('4242 4242 4242 1234')).toBe('1234');
  });
});
