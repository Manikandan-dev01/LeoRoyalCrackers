/**
 * src/modules/products/services/productsApi.ts
 * Dedicated API service for Products, Product Types, and Catalog
 */

import axios from "axios";
import { BASE_URL } from "../../../config/api";
import { getApiErrorMessage } from "../../auth/services/authApi";
import type { ProductPayload, ProductTypePayload, ShopAuthPayload } from "../types";

export * from "../types";
export { getApiErrorMessage };

export const productKeys = { all: ["products"] as const };

export const fetchProducts = async (): Promise<ProductPayload[]> => {
  const { data } = await axios.get(`${BASE_URL}products/`);
  return Array.isArray(data.data) ? data.data : (data?.results ?? []);
};

export const fetchProductById = async (id: number): Promise<ProductPayload> => {
  const { data } = await axios.get(`${BASE_URL}products/`, { params: { id } });
  return data.data;
};

export const createProduct = async (payload: ProductPayload) => {
  const { data } = await axios.post(`${BASE_URL}products/`, payload);
  return data;
};

export const updateProduct = async (payload: ProductPayload) => {
  const { data } = await axios.put(`${BASE_URL}products/`, payload);
  return data;
};

export const deleteProduct = async (id: number) => {
  const { data } = await axios.delete(`${BASE_URL}products/`, { params: { id } });
  return data;
};

export const fetchProductTypes = async (): Promise<ProductTypePayload[]> => {
  const { data } = await axios.get(`${BASE_URL}product-types/`);
  return Array.isArray(data.data) ? data.data : [];
};

export const createProductType = async (payload: ProductTypePayload) => {
  const { data } = await axios.post(`${BASE_URL}product-types/`, payload);
  return data;
};

export const updateProductType = async (payload: ProductTypePayload) => {
  const { data } = await axios.put(`${BASE_URL}product-types/`, payload);
  return data;
};

export const deleteProductType = async (id: number) => {
  const { data } = await axios.delete(`${BASE_URL}product-types/`, { params: { id } });
  return data;
};

export const fetchShopStatus = async (): Promise<ShopAuthPayload[]> => {
  const { data } = await axios.get(`${BASE_URL}shop-auth/`);
  return Array.isArray(data) ? data : (data?.data || []);
};

export const createShopStatus = async (payload: ShopAuthPayload) => {
  const { data } = await axios.post(`${BASE_URL}shop-auth/`, payload);
  return data;
};

export const updateShopStatus = async (id: number, ShopFlag: number) => {
  const token = localStorage.getItem("leo_admin_token");
  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const { data } = await axios.put(
    `${BASE_URL}shop-auth/${id}/`,
    { ShopFlag },
    { headers }
  );
  return data;
};
