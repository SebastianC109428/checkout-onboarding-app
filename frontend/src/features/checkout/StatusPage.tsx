import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import type { TransactionStatus } from '../../types';
import { formatCOP } from '../../utils/format';
import { fetchProducts } from '../products/productsSlice';
import { resetCheckout } from './checkoutSlice';
import { clearPaymentSession } from './paymentSessionSlice';
import { refreshTransaction } from './transactionThunks';
import styles from './StatusPage.module.css';

export const MAX_POLL_ATTEMPTS = 15;

interface Props {
  /** Cada cuánto se consulta el estado mientras está PENDING. */
  pollIntervalMs?: number;
  /** Tiempo antes de volver automáticamente a la tienda. */
  redirectAfterMs?: number;
}

const COPY: Record<Exclude<TransactionStatus, 'PENDING'>, { icon: string; title: string; text: string }> = {
  APPROVED: { icon: '✓', title: '¡Pago aprobado!', text: 'Recibimos tu pago. Te enviaremos el pedido pronto.' },
  DECLINED: {
    icon: '✕',
    title: 'Pago rechazado',
    text: 'Tu banco rechazó la transacción. No se realizó ningún cobro.',
  },
  VOIDED: { icon: '✕', title: 'Pago anulado', text: 'La transacción fue anulada. No se realizó ningún cobro.' },
  ERROR: {
    icon: '!',
    title: 'No pudimos procesar el pago',
    text: 'Ocurrió un error con la pasarela de pagos. No se realizó ningún cobro.',
  },
};

/** Paso 4: resultado del pago. Si sigue PENDING consulta periódicamente al backend. */
export function StatusPage({ pollIntervalMs = 2000, redirectAfterMs = 10000 }: Props) {
  const dispatch = useAppDispatch();
  const transaction = useAppSelector((s) => s.checkout.transaction);
  const delivery = useAppSelector((s) => s.checkout.delivery);
  const [attempts, setAttempts] = useState(0);

  const status = transaction?.status;
  const id = transaction?.id;
  const isPending = status === 'PENDING';
  const gaveUp = isPending && attempts >= MAX_POLL_ATTEMPTS;

  const backToStore = useCallback(() => {
    dispatch(resetCheckout());
    dispatch(clearPaymentSession());
    // Paso 5: se recargan los productos para mostrar el stock actualizado.
    void dispatch(fetchProducts());
  }, [dispatch]);

  // Mientras esté PENDING, consulta el estado (también tras refrescar la página).
  useEffect(() => {
    if (!id || !isPending || gaveUp) return;
    const timer = setTimeout(async () => {
      await dispatch(refreshTransaction(id));
      setAttempts((a) => a + 1);
    }, pollIntervalMs);
    return () => clearTimeout(timer);
  }, [id, isPending, gaveUp, attempts, pollIntervalMs, dispatch]);

  // Con un estado final, vuelve sola a la tienda después de unos segundos.
  useEffect(() => {
    if (!status || isPending) return;
    const timer = setTimeout(backToStore, redirectAfterMs);
    return () => clearTimeout(timer);
  }, [status, isPending, redirectAfterMs, backToStore]);

  if (!transaction) {
    return (
      <section className={styles.page}>
        <button type="button" className={styles.primary} onClick={backToStore}>
          Volver a la tienda
        </button>
      </section>
    );
  }

  if (isPending) {
    return (
      <section className={styles.page} aria-live="polite">
        <div className={`${styles.icon} ${styles.pending}`} aria-hidden="true">
          <span className={styles.spinner} />
        </div>
        <h1 className={styles.title}>{gaveUp ? 'Tu pago sigue en proceso' : 'Procesando tu pago…'}</h1>
        <p className={styles.text}>
          {gaveUp
            ? 'La pasarela aún no confirma el resultado. Puedes consultar de nuevo en unos segundos.'
            : 'No cierres esta página. Esto toma solo unos segundos.'}
        </p>
        <p className={styles.reference}>Referencia: {transaction.reference}</p>
        {gaveUp && (
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={() => setAttempts(0)}>
              Consultar de nuevo
            </button>
            <button type="button" className={styles.secondary} onClick={backToStore}>
              Volver a la tienda
            </button>
          </div>
        )}
      </section>
    );
  }

  const copy = COPY[transaction.status as Exclude<TransactionStatus, 'PENDING'>];
  const approved = transaction.status === 'APPROVED';
  const deliveryCancelled = approved && transaction.delivery?.status === 'CANCELLED';

  return (
    <section className={styles.page} aria-live="polite">
      <div className={`${styles.icon} ${approved ? styles.success : styles.failure}`} aria-hidden="true">
        {copy.icon}
      </div>
      <h1 className={styles.title}>{copy.title}</h1>
      <p className={styles.text}>
        {deliveryCancelled
          ? 'Tu pago fue aprobado, pero el producto se agotó mientras procesábamos tu compra. Te contactaremos para el reembolso.'
          : copy.text}
      </p>

      <dl className={styles.receipt}>
        <div>
          <dt>Referencia</dt>
          <dd>{transaction.reference}</dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd>{formatCOP(transaction.totalAmountInCents)}</dd>
        </div>
        {approved && !deliveryCancelled && delivery && (
          <div>
            <dt>Entrega en</dt>
            <dd>
              {delivery.address}, {delivery.city}
            </dd>
          </div>
        )}
      </dl>

      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={backToStore}>
          Volver a la tienda
        </button>
        <p className={styles.hint}>Te llevaremos a la tienda en unos segundos.</p>
      </div>
    </section>
  );
}
