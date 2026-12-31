export interface CustomerProductPayload {
  id?: number;
  customer_uid?: string;
  product_id?: number;
  product_type: string;
  product_name: string;
  quantity: number;
  mrp_price: number;
  offers?: number;
  net_amount: number;
  has_offer?: boolean;
}

export interface CustomerProductsPayload {
  customer_uid: string;
  products: CustomerProductPayload[];
}

export interface CustomerSinglePayload {
  id?: number;
  customer_uid: string;
  cus_name: string;
  cus_mobileNumber: string;
  state: string;
  city?: string;
  area?: string;
  note?: string;
  Hand_fee?: number;
  total_products: number;
  total_mrp: number;
  total_net_amount: number;
  Payment?: boolean | string;
  sentTocustomer?: string;
  flag?: boolean;
}

export interface CustomerData extends CustomerSinglePayload {
  products?: CustomerProductPayload[];
}
