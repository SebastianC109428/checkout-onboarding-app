import { useAppSelector } from './app/hooks';
import { Header } from './components/Header';
import { PaymentModal } from './features/checkout/PaymentModal';
import { ProductPage } from './features/products/ProductPage';

/** Flujo: 1 Producto → 2 Tarjeta/Entrega (modal) → 3 Resumen → 4 Estado final → 5 Producto */
export default function App() {
  const step = useAppSelector((state) => state.checkout.step);

  return (
    <>
      <Header />
      <main>
        <ProductPage />
      </main>
      {step === 'FORM' && <PaymentModal />}
    </>
  );
}
