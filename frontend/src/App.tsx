import { Header } from './components/Header';
import { ProductPage } from './features/products/ProductPage';

export default function App() {
  return (
    <>
      <Header />
      <main>
        <ProductPage />
      </main>
    </>
  );
}
