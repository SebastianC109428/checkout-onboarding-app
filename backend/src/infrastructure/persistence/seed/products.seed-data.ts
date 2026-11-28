import { Product } from '../../../domain/entities/product';

/** Productos de ejemplo. Precios en centavos de COP. */
export const SEED_PRODUCTS: Omit<Product, 'id'>[] = [
  {
    name: 'Audífonos inalámbricos Pulse',
    description:
      'Audífonos Bluetooth 5.3 con cancelación activa de ruido, 30 horas de batería y estuche de carga USB-C.',
    imageUrl: 'https://placehold.co/600x600/png?text=Pulse',
    priceInCents: 18_990_000,
    stock: 12,
  },
  {
    name: 'Smartwatch Fit Pro',
    description:
      'Reloj inteligente con GPS, monitor de ritmo cardíaco, resistencia al agua 5 ATM y pantalla AMOLED.',
    imageUrl: 'https://placehold.co/600x600/png?text=Fit+Pro',
    priceInCents: 34_990_000,
    stock: 8,
  },
  {
    name: 'Parlante Bluetooth Boom Mini',
    description: 'Parlante portátil a prueba de salpicaduras con 12 horas de reproducción continua.',
    imageUrl: 'https://placehold.co/600x600/png?text=Boom+Mini',
    priceInCents: 12_990_000,
    stock: 20,
  },
  {
    name: 'Teclado mecánico K70 Lite',
    description: 'Teclado mecánico compacto 75% con switches intercambiables e iluminación RGB.',
    imageUrl: 'https://placehold.co/600x600/png?text=K70+Lite',
    priceInCents: 25_990_000,
    stock: 5,
  },
];
