import { useAppSelector } from './app/hooks';
import { Header } from './components/Header';
import { PaymentModal } from './features/checkout/PaymentModal';
import { StatusPage } from './features/checkout/StatusPage';
import { SummaryBackdrop } from './features/checkout/SummaryBackdrop';
import { ProductPage } from './features/products/ProductPage';

/**
 * Flujo de 5 pasos, gobernado por checkout.step (persistido en localStorage,
 * así un refresh retoma el paso donde estaba el cliente):
 * 1 Producto → 2 Tarjeta/Entrega (modal) → 3 Resumen (backdrop) → 4 Estado final → 5 Producto
 */
export default function App() {
  const step = useAppSelector((state) => state.checkout.step);

  return (
    <>
      <Header />
      <main>{step === 'STATUS' ? <StatusPage /> : <ProductPage />}</main>
      {step === 'FORM' && <PaymentModal />}
      {step === 'SUMMARY' && <SummaryBackdrop />}
    </>
  );
}
