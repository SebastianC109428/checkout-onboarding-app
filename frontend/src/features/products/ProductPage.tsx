import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { startCheckout } from '../checkout/checkoutSlice';
import { fetchProducts } from './productsSlice';
import { ProductCard } from './ProductCard';
import styles from './ProductPage.module.css';

export function ProductPage() {
  const dispatch = useAppDispatch();
  const { items, status, error } = useAppSelector((state) => state.products);

  useEffect(() => {
    if (status === 'idle') void dispatch(fetchProducts());
  }, [status, dispatch]);

  const handleBuy = (productId: string, quantity: number) =>
    dispatch(startCheckout({ productId, quantity }));

  return (
    <section className={styles.page} aria-labelledby="products-title">
      <h1 id="products-title" className={styles.title}>
        Productos
      </h1>

      {status === 'loading' && items.length === 0 && (
        <div className={styles.grid} aria-busy="true" aria-label="Cargando productos">
          {[0, 1, 2].map((i) => (
            <div key={i} className={styles.skeleton} />
          ))}
        </div>
      )}

      {status === 'failed' && (
        <div className={styles.error} role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => void dispatch(fetchProducts())}>
            Reintentar
          </button>
        </div>
      )}

      {items.length > 0 && (
        <div className={styles.grid}>
          {items.map((product) => (
            <ProductCard key={product.id} product={product} onBuy={handleBuy} />
          ))}
        </div>
      )}

      {status === 'succeeded' && items.length === 0 && (
        <p className={styles.empty}>No hay productos disponibles por ahora.</p>
      )}
    </section>
  );
}
