import {
  isCardNumberValid,
  isCvcValid,
  isExpiryValid,
} from '../../utils/card';

/** Valores del formulario. Viven solo en el estado local del componente. */
export interface CheckoutFormValues {
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvc: string;
  installments: number;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  region: string;
  postalCode: string;
  acceptPolicy: boolean;
  acceptPersonalData: boolean;
}

export type CheckoutFormErrors = Partial<Record<keyof CheckoutFormValues, string>>;

export const emptyFormValues: CheckoutFormValues = {
  cardNumber: '',
  cardHolder: '',
  expiry: '',
  cvc: '',
  installments: 1,
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  region: '',
  postalCode: '',
  acceptPolicy: false,
  acceptPersonalData: false,
};

export const INSTALLMENT_OPTIONS = [1, 2, 3, 6, 12, 24, 36];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const lengthBetween = (value: string, min: number, max: number) => {
  const length = value.trim().length;
  return length >= min && length <= max;
};

/** Mismas reglas que valida el backend, para dar feedback inmediato. */
export const validateCheckoutForm = (
  v: CheckoutFormValues,
  now: Date = new Date(),
): CheckoutFormErrors => {
  const errors: CheckoutFormErrors = {};

  if (!isCardNumberValid(v.cardNumber)) errors.cardNumber = 'Ingresa una tarjeta VISA o Mastercard válida';
  if (!lengthBetween(v.cardHolder, 3, 60)) errors.cardHolder = 'Ingresa el nombre como aparece en la tarjeta';
  if (!isExpiryValid(v.expiry, now)) errors.expiry = 'Fecha inválida o vencida (MM/AA)';
  if (!isCvcValid(v.cvc)) errors.cvc = 'El CVC tiene 3 dígitos';

  if (!lengthBetween(v.fullName, 3, 120)) errors.fullName = 'Ingresa tu nombre completo';
  if (!EMAIL_RE.test(v.email.trim())) errors.email = 'Ingresa un correo válido';
  if (!/^\+?\d{7,15}$/.test(v.phone.replace(/\s/g, ''))) errors.phone = 'Ingresa un teléfono de 7 a 15 dígitos';

  if (!lengthBetween(v.address, 5, 200)) errors.address = 'Ingresa la dirección de entrega';
  if (!lengthBetween(v.city, 2, 80)) errors.city = 'Ingresa la ciudad';
  if (!lengthBetween(v.region, 2, 80)) errors.region = 'Ingresa el departamento';
  if (!/^\d{4,10}$/.test(v.postalCode.trim())) errors.postalCode = 'Código postal de 4 a 10 dígitos';

  if (!v.acceptPolicy) errors.acceptPolicy = 'Debes aceptar la política de privacidad';
  if (!v.acceptPersonalData) errors.acceptPersonalData = 'Debes autorizar el tratamiento de datos';

  return errors;
};
