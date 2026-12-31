export interface ProductPayload {
  id?: number | string;
  product_name: string;
  product_type: string;
  mrp_price: number;
  offers?: number;
  net_amount: number;
  stock_date: string; // YYYY-MM-DD
  product_image?: string; // URL or Base64
  product_description?: string;
  flag?: boolean;
  /** Set only on synthetic Combo Offer cards */
  isCombo?: boolean;
  /** Combo items list – only on combo cards */
  items?: { name: string; image: string; qty: number }[];
}

export interface ProductTypePayload {
  id?: number;
  type_name: string;
  created_at?: string;
}

export interface ShopAuthPayload {
  id?: number;
  ShopFlag: number; // 1 for Open, 0 for Closed
}
