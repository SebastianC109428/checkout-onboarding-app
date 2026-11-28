import type { CardBrand } from '../utils/card';
import styles from './CardBrandBadge.module.css';

const LABELS: Record<CardBrand, string> = { VISA: 'VISA', MASTERCARD: 'Mastercard' };

/** Distintivo de la marca detectada. Se puede reemplazar por los logos oficiales de cada marca. */
export function CardBrandBadge({ brand }: { brand: CardBrand | null }) {
  if (!brand) return null;
  return (
    <span
      className={`${styles.badge} ${brand === 'VISA' ? styles.visa : styles.mastercard}`}
      data-testid="card-brand"
    >
      {LABELS[brand]}
    </span>
  );
}
