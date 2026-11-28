export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  priceInCents: number;
  stock: number;
}

export interface Fees {
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  currency: string;
}

export type TransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';

export type DeliveryStatus = 'PENDING' | 'ASSIGNED' | 'CANCELLED';

export interface Delivery {
  id: string;
  address: string;
  city: string;
  region: string;
  postalCode: string;
  status: DeliveryStatus;
}

export interface Transaction {
  id: string;
  reference: string;
  status: TransactionStatus;
  productId: string;
  quantity: number;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalAmountInCents: number;
  currency: string;
  delivery: Delivery | null;
}
