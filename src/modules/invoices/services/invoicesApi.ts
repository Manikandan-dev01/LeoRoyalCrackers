/**
 * src/modules/invoices/services/invoicesApi.ts
 * Dedicated API service for Invoices and WhatsApp Order PDF Dispatch
 */

import axios from "axios";
import { BASE_URL } from "../../../config/api";

export interface OrderPdfMeta {
  orderId: string;
  customerName: string;
  city: string;
  mobile: string;
  netAmount: number;
}

/** Send an order PDF to the shop's WhatsApp via the Django backend. */
export const sendOrderPdf = async (file: File, meta: OrderPdfMeta) => {
  const form = new FormData();
  form.append("file", file, file.name);
  form.append("order_id", meta.orderId);
  form.append("customer_name", meta.customerName);
  form.append("city", meta.city);
  form.append("mobile", meta.mobile);
  form.append("net_amount", String(meta.netAmount));
  const { data } = await axios.post(`${BASE_URL}whatsapp-order/`, form);
  return data;
};
