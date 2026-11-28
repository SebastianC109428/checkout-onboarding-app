import { useState } from 'react';
import { QuantityStepper } from '../../components/QuantityStepper';
import type { Product } from '../../types';
import { formatCOP } from '../../utils/format';
import { MAX_UNITS_PER_ORDER } from '../checkout/checkoutSlice';
import styles from './ProductCard.module.css';

interface Props {
  product: Product;
  onBuy: (productId: string, quantity: number) => void;
}

export function ProductCard({ product, onBuy }: Props) {
  const [quantity, setQuantity] = useState(1);
  const soldOut = product.stock <= 0;
  const maxQuantity = Math.min(product.stock, MAX_UNITS_PER_ORDER);
  const lowStock = !soldOut && product.stock <= 5;

  return (
    <article className={styles.card} aria-labelledby={`product-${product.id}`}>
      <div className={styles.media}>
        <img src={product.imageUrl} alt={product.name} loading="lazy" width={600} height={600} />
        <span
          className={`${styles.badge} ${soldOut ? styles.badgeSoldOut : lowStock ? styles.badgeLow : ''}`}
        >
          {soldOut ? 'Agotado' : `${product.stock} disponibles`}
        </span>
      </div>

      <div className={styles.body}>
        <h2 id={`product-${product.id}`} className={styles.name}>
          {product.name}
        </h2>
        <p className={styles.description}>{product.description}</p>
        <p className={styles.price}>{formatCOP(product.priceInCents)}</p>

        {!soldOut && (
          <div className={styles.quantityRow}>
            <span className={styles.quantityLabel}>Cantidad</span>
            <QuantityStepper
              label={`Cantidad de ${product.name}`}
              value={quantity}
              max={maxQuantity}
              onChange={setQuantity}
            />
          </div>
        )}

        <button
          type="button"
          className={styles.buy}
          disabled={soldOut}
          onClick={() => onBuy(product.id, quantity)}
        >
          <span aria-hidden="true">💳</span> Pagar con tarjeta de crédito
        </button>
      </div>
    </article>
  );
}
