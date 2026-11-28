export enum DeliveryStatus {
  PENDING = 'PENDING',
  ASSIGNED = 'ASSIGNED',
  CANCELLED = 'CANCELLED',
}

export interface Delivery {
  id: string;
  transactionId: string;
  customerId: string;
  address: string;
  city: string;
  region: string;
  postalCode: string;
  status: DeliveryStatus;
  createdAt: Date;
}
