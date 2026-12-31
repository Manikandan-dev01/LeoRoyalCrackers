/**
 * src/modules/customers/services/customersApi.ts
 * Dedicated API service for Customers and Customer Orders
 */

import axios from "axios";
import { BASE_URL } from "../../../config/api";
import type {
  CustomerSinglePayload,
  CustomerProductPayload,
  CustomerProductsPayload,
  CustomerData,
} from "../types";

export * from "../types";

export const fetchPendingCustomers = async (): Promise<CustomerData[]> => {
  const { data } = await axios.get(`${BASE_URL}customers/`, { params: { status: "pending" } });
  return Array.isArray(data.data) ? data.data : (data?.results ?? []);
};

export const fetchCompletedCustomers = async (): Promise<CustomerData[]> => {
  const { data } = await axios.get(`${BASE_URL}customers/`, { params: { status: "completed" } });
  return Array.isArray(data.data) ? data.data : (data?.results ?? []);
};

export const fetchCustomerById = async (id: number): Promise<CustomerData> => {
  const { data } = await axios.get(`${BASE_URL}customers/`, { params: { id } });
  return data.data;
};

export const createCustomerSingleData = async (payload: CustomerSinglePayload) => {
  const { data } = await axios.post(`${BASE_URL}customers/`, payload);
  return data;
};

export const updateCustomer = async (
  payload: Partial<CustomerSinglePayload> & { customer_uid: string }
) => {
  const { data } = await axios.put(`${BASE_URL}customers/`, payload);
  return data;
};

export const deleteCustomer = async (id: number) => {
  const { data } = await axios.delete(`${BASE_URL}customers/`, { params: { id } });
  return data;
};

export const deleteCustomerOrderByUid = async (customerUid: string) => {
  const { data } = await axios.delete(`${BASE_URL}customers/`, { params: { customer_uid: customerUid } });
  return data;
};

export const fetchCustomerProducts = async (customerUid: string): Promise<CustomerProductPayload[]> => {
  const { data } = await axios.get(`${BASE_URL}customer-products/`, {
    params: { customer_uid: customerUid },
  });
  return Array.isArray(data.data) ? data.data : [];
};

export const createCustomerProducts = async (payload: CustomerProductsPayload) => {
  const { data } = await axios.post(`${BASE_URL}customer-products/`, payload);
  return data;
};

export const deleteCustomerProducts = async (customerUid: string) => {
  const { data } = await axios.delete(`${BASE_URL}customer-products/`, {
    params: { customer_uid: customerUid },
  });
  return data;
};

/**
 * 2-step customer order save:
 *   1. Create the parent Customer row
 *   2. Insert the CustomerProducts rows
 *   Rolls back the parent row if the second step fails.
 */
export const saveCustomerInTwoSteps = async (
  singlePayload: CustomerSinglePayload,
  productsPayload: CustomerProductsPayload
) => {
  const singleRes = await createCustomerSingleData(singlePayload);
  try {
    const productsRes = await createCustomerProducts(productsPayload);
    return { singleRes, productsRes };
  } catch (err) {
    try {
      const customerId = singleRes?.data?.id as number | undefined;
      if (customerId) await deleteCustomer(customerId);
    } catch {
      /* ignore rollback errors */
    }
    throw err;
  }
};

export { fetchOffers, fetchOfferProducts } from "../../offers/services/offersApi";
