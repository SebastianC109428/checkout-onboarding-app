export type CardBrand = 'VISA' | 'MASTERCARD';

export const onlyDigits = (value: string): string => value.replace(/\D/g, '');

/** Detecta la marca por el prefijo (BIN). VISA: 4. Mastercard: 51-55 y 2221-2720. */
export const detectBrand = (cardNumber: string): CardBrand | null => {
  const digits = onlyDigits(cardNumber);
  if (/^4/.test(digits)) return 'VISA';
  if (/^5[1-5]/.test(digits)) return 'MASTERCARD';
  if (digits.length >= 4) {
    const prefix = Number(digits.slice(0, 4));
    if (prefix >= 2221 && prefix <= 2720) return 'MASTERCARD';
  }
  return null;
};

/** Algoritmo de Luhn: detecta errores de digitación en el número de tarjeta. */
export const isLuhnValid = (cardNumber: string): boolean => {
  const digits = onlyDigits(cardNumber);
  if (digits.length === 0) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
};

/** "4242424242424242" → "4242 4242 4242 4242" (máximo 19 dígitos). */
export const formatCardNumber = (value: string): string =>
  onlyDigits(value)
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

/** "1229" → "12/29" mientras el usuario escribe. */
export const formatExpiry = (value: string): string => {
  const digits = onlyDigits(value).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

export const parseExpiry = (value: string): { month: string; year: string } | null => {
  const match = /^(\d{2})\/(\d{2})$/.exec(value.trim());
  return match ? { month: match[1], year: match[2] } : null;
};

/** La tarjeta es válida hasta el último día del mes de vencimiento. */
export const isExpiryValid = (value: string, now: Date = new Date()): boolean => {
  const parsed = parseExpiry(value);
  if (!parsed) return false;
  const month = Number(parsed.month);
  const year = 2000 + Number(parsed.year);
  if (month < 1 || month > 12) return false;
  const endOfMonth = new Date(year, month, 1); // primer día del mes siguiente
  const maxDate = new Date(now.getFullYear() + 20, now.getMonth(), 1);
  return endOfMonth > now && endOfMonth <= maxDate;
};

export const isCvcValid = (value: string): boolean => /^\d{3}$/.test(value);

export const isCardNumberValid = (value: string): boolean => {
  const digits = onlyDigits(value);
  const brand = detectBrand(digits);
  if (!brand) return false;
  const validLength = brand === 'VISA' ? [13, 16, 19].includes(digits.length) : digits.length === 16;
  return validLength && isLuhnValid(digits);
};

export const last4 = (value: string): string => onlyDigits(value).slice(-4);
