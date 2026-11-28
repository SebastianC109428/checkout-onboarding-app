import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { CardBrandBadge } from '../../components/CardBrandBadge';
import { TextField } from '../../components/TextField';
import { detectBrand, formatCardNumber, formatExpiry, onlyDigits } from '../../utils/card';
import { formatCOP } from '../../utils/format';
import {
  emptyFormValues,
  INSTALLMENT_OPTIONS,
  validateCheckoutForm,
  type CheckoutFormErrors,
  type CheckoutFormValues,
} from './checkoutForm';
import { cancelCheckout } from './checkoutSlice';
import { fetchAcceptance, preparePayment } from './paymentSessionSlice';
import styles from './PaymentModal.module.css';

type Field = keyof CheckoutFormValues;

const formatters: Partial<Record<Field, (value: string) => string>> = {
  cardNumber: formatCardNumber,
  expiry: formatExpiry,
  cvc: (v) => onlyDigits(v).slice(0, 3),
  postalCode: (v) => onlyDigits(v).slice(0, 10),
};

export function PaymentModal() {
  const dispatch = useAppDispatch();
  const checkout = useAppSelector((s) => s.checkout);
  const product = useAppSelector((s) => s.products.items.find((p) => p.id === s.checkout.productId));
  const { acceptance, acceptanceStatus, tokenizing, error } = useAppSelector((s) => s.paymentSession);

  // Si el cliente vuelve del resumen o refresca, se recuperan contacto y entrega.
  // Los datos de la tarjeta siempre se vuelven a pedir (no se guardan).
  const [values, setValues] = useState<CheckoutFormValues>(() => ({
    ...emptyFormValues,
    ...checkout.customer,
    ...checkout.delivery,
    installments: checkout.installments,
  }));
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (acceptanceStatus === 'idle') void dispatch(fetchAcceptance());
  }, [acceptanceStatus, dispatch]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dispatch(cancelCheckout());
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [dispatch]);

  const errors: CheckoutFormErrors = validateCheckoutForm(values);
  const visibleError = (field: Field) => (submitted || touched[field] ? errors[field] : undefined);

  const text = (field: Field) => ({
    id: field,
    name: field,
    value: values[field] as string,
    error: visibleError(field),
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      const format = formatters[field];
      setValues((v) => ({ ...v, [field]: format ? format(e.target.value) : e.target.value }));
    },
    onBlur: () => setTouched((t) => ({ ...t, [field]: true })),
  });

  const check = (field: 'acceptPolicy' | 'acceptPersonalData') => ({
    checked: values[field],
    onChange: (e: ChangeEvent<HTMLInputElement>) =>
      setValues((v) => ({ ...v, [field]: e.target.checked })),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0 || !acceptance) return;
    void dispatch(preparePayment(values));
  };

  const brand = detectBrand(values.cardNumber);

  return (
    <div className={styles.overlay} onClick={() => dispatch(cancelCheckout())}>
      <div
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className={styles.header}>
          <div>
            <h2 id="payment-title" className={styles.title}>
              Pago con tarjeta
            </h2>
            {product && (
              <p className={styles.subtitle}>
                {checkout.quantity} × {product.name} · {formatCOP(product.priceInCents * checkout.quantity)}
              </p>
            )}
          </div>
          <button
            type="button"
            className={styles.close}
            aria-label="Cerrar"
            onClick={() => dispatch(cancelCheckout())}
          >
            ×
          </button>
        </header>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <fieldset className={styles.section}>
            <legend className={styles.legend}>Tarjeta de crédito</legend>
            <TextField
              {...text('cardNumber')}
              label="Número de tarjeta"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="0000 0000 0000 0000"
              adornment={<CardBrandBadge brand={brand} />}
            />
            <TextField
              {...text('cardHolder')}
              label="Nombre en la tarjeta"
              autoComplete="cc-name"
              placeholder="Como aparece en la tarjeta"
            />
            <div className={styles.row}>
              <TextField
                {...text('expiry')}
                label="Vencimiento"
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="MM/AA"
              />
              <TextField
                {...text('cvc')}
                label="CVC"
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder="123"
                type="password"
              />
            </div>
            <div className={styles.selectField}>
              <label htmlFor="installments">Cuotas</label>
              <select
                id="installments"
                value={values.installments}
                onChange={(e) => setValues((v) => ({ ...v, installments: Number(e.target.value) }))}
              >
                {INSTALLMENT_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'cuota' : 'cuotas'}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>

          <fieldset className={styles.section}>
            <legend className={styles.legend}>Datos de contacto</legend>
            <TextField {...text('fullName')} label="Nombre completo" autoComplete="name" />
            <TextField {...text('email')} label="Correo electrónico" type="email" autoComplete="email" />
            <TextField {...text('phone')} label="Celular" type="tel" inputMode="tel" autoComplete="tel" />
          </fieldset>

          <fieldset className={styles.section}>
            <legend className={styles.legend}>Dirección de entrega</legend>
            <TextField {...text('address')} label="Dirección" autoComplete="street-address" />
            <div className={styles.row}>
              <TextField {...text('city')} label="Ciudad" autoComplete="address-level2" />
              <TextField {...text('region')} label="Departamento" autoComplete="address-level1" />
            </div>
            <TextField
              {...text('postalCode')}
              label="Código postal"
              inputMode="numeric"
              autoComplete="postal-code"
            />
          </fieldset>

          <fieldset className={styles.section}>
            <legend className="visually-hidden">Autorizaciones</legend>
            {acceptanceStatus === 'failed' && (
              <p className={styles.alert} role="alert">
                No pudimos cargar los términos de la pasarela.{' '}
                <button type="button" className={styles.link} onClick={() => void dispatch(fetchAcceptance())}>
                  Reintentar
                </button>
              </p>
            )}
            <label className={styles.checkbox}>
              <input type="checkbox" {...check('acceptPolicy')} />
              <span>
                Acepto la{' '}
                {acceptance ? (
                  <a href={acceptance.policyUrl} target="_blank" rel="noreferrer">
                    política de privacidad
                  </a>
                ) : (
                  'política de privacidad'
                )}
              </span>
            </label>
            {submitted && errors.acceptPolicy && <p className={styles.fieldError}>{errors.acceptPolicy}</p>}
            <label className={styles.checkbox}>
              <input type="checkbox" {...check('acceptPersonalData')} />
              <span>
                Autorizo el{' '}
                {acceptance ? (
                  <a href={acceptance.personalDataUrl} target="_blank" rel="noreferrer">
                    tratamiento de mis datos personales
                  </a>
                ) : (
                  'tratamiento de mis datos personales'
                )}
              </span>
            </label>
            {submitted && errors.acceptPersonalData && (
              <p className={styles.fieldError}>{errors.acceptPersonalData}</p>
            )}
          </fieldset>

          {error && (
            <p className={styles.alert} role="alert">
              {error}
            </p>
          )}

          <div className={styles.footer}>
            <button type="submit" className={styles.submit} disabled={tokenizing || !acceptance}>
              {tokenizing ? 'Validando tarjeta…' : 'Continuar'}
            </button>
            <p className={styles.secure}>🔒 Tus datos de tarjeta van por conexión segura directo a la pasarela de pagos; no los guardamos.</p>
          </div>
        </form>
      </div>
    </div>
  );
}
