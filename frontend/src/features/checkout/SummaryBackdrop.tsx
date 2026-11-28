import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { formatCOP } from '../../utils/format';
import { fetchFees } from '../products/productsSlice';
import { backToForm, cancelCheckout } from './checkoutSlice';
import { payTransaction } from './transactionThunks';
import styles from './SummaryBackdrop.module.css';

/** Paso 3: resumen del pago en un backdrop sobre la página del producto. */
export function SummaryBackdrop() {
  const dispatch = useAppDispatch();
  const checkout = useAppSelector((s) => s.checkout);
  const product = useAppSelector((s) => s.products.items.find((p) => p.id === s.checkout.productId));
  const { fees, feesStatus } = useAppSelector((s) => s.products);
  const { cardToken, paying, payError } = useAppSelector((s) => s.paymentSession);

  useEffect(() => {
    if (feesStatus === 'idle') void dispatch(fetchFees());
  }, [feesStatus, dispatch]);

  const productAmount = product ? product.priceInCents * checkout.quantity : 0;
  const total = fees ? productAmount + fees.baseFeeInCents + fees.deliveryFeeInCents : 0;
  // Tras refrescar la página el token de la tarjeta ya no existe (no se guarda).
  const needsCard = !cardToken;
  const canPay = !!product && !!fees && !needsCard && !paying;

  return (
    <div className={styles.backdrop}>
      <section
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="summary-title"
      >
        <div className={styles.handle} aria-hidden="true" />
        <h2 id="summary-title" className={styles.title}>
          Resumen de tu compra
        </h2>

        {!product || !fees ? (
          feesStatus === 'failed' ? (
            <p className={styles.error} role="alert">
              No pudimos calcular el total.{' '}
              <button type="button" className={styles.link} onClick={() => void dispatch(fetchFees())}>
                Reintentar
              </button>
            </p>
          ) : (
            <p className={styles.muted}>Calculando total…</p>
          )
        ) : (
          <dl className={styles.lines}>
            <div className={styles.line}>
              <dt>
                {product.name} × {checkout.quantity}
              </dt>
              <dd>{formatCOP(productAmount)}</dd>
            </div>
            <div className={styles.line}>
              <dt>Tarifa base</dt>
              <dd>{formatCOP(fees.baseFeeInCents)}</dd>
            </div>
            <div className={styles.line}>
              <dt>Envío</dt>
              <dd>{formatCOP(fees.deliveryFeeInCents)}</dd>
            </div>
            <div className={`${styles.line} ${styles.total}`}>
              <dt>Total</dt>
              <dd>{formatCOP(total)}</dd>
            </div>
          </dl>
        )}

        <div className={styles.details}>
          {checkout.card && (
            <p>
              <span className={styles.detailLabel}>Tarjeta</span>
              {checkout.card.brand === 'VISA' ? 'VISA' : 'Mastercard'} •••• {checkout.card.last4} ·{' '}
              {checkout.installments} {checkout.installments === 1 ? 'cuota' : 'cuotas'}
            </p>
          )}
          {checkout.delivery && (
            <p>
              <span className={styles.detailLabel}>Entrega</span>
              {checkout.delivery.address}, {checkout.delivery.city}
            </p>
          )}
        </div>

        {needsCard && (
          <p className={styles.notice} role="status">
            Por seguridad no guardamos los datos de tu tarjeta. Vuelve a ingresarlos para continuar.
          </p>
        )}
        {payError && (
          <p className={styles.error} role="alert">
            {payError}
          </p>
        )}

        <div className={styles.actions}>
          {needsCard ? (
            <button type="button" className={styles.primary} onClick={() => dispatch(backToForm())}>
              Ingresar tarjeta
            </button>
          ) : (
            <button
              type="button"
              className={styles.primary}
              disabled={!canPay}
              onClick={() => void dispatch(payTransaction())}
            >
              {paying ? 'Procesando pago…' : `Pagar ${fees && product ? formatCOP(total) : ''}`.trim()}
            </button>
          )}
          <div className={styles.secondaryRow}>
            <button
              type="button"
              className={styles.secondary}
              disabled={paying}
              onClick={() => dispatch(backToForm())}
            >
              Editar datos
            </button>
            <button
              type="button"
              className={styles.secondary}
              disabled={paying}
              onClick={() => dispatch(cancelCheckout())}
            >
              Cancelar
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
