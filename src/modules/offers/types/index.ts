export interface OfferProductPayload {
  id?: number;
  offer_id?: string;
  product_type: string;
  product_name: string;
  quantity: number;
  mrp_price: number;
  offer_price: number;
  net_price: number;
  product_image?: string;
}

export interface OfferProductsPayload {
  offer_id: string;
  products: OfferProductPayload[];
}

export interface OfferSinglePayload {
  offer_id: string;
  total_products: number;
  total_quantity: number;
  total_mrp: number;
  total_netprice: number;
  banner_image?: string;
}

export interface OfferData {
  id?: number;
  offer_id: string;
  total_products: number;
  total_quantity: number;
  total_mrp: number | string;
  total_netprice: number | string;
  banner_image?: string;
  products?: OfferProductPayload[];
  [key: string]: unknown;
}
