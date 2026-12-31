/**
 * src/modules/offers/services/offersApi.ts
 * Dedicated API service for Promotional Offers and Bundles
 */

import axios from "axios";
import { BASE_URL } from "../../../config/api";
import { getApiErrorMessage } from "../../auth/services/authApi";
import type {
  OfferProductPayload,
  OfferProductsPayload,
  OfferSinglePayload,
  OfferData,
} from "../types";

export * from "../types";
export type { ProductPayload } from "../../products/types";

export const fetchOffers = async (): Promise<any[]> => {
  const { data } = await axios.get(`${BASE_URL}offers/`);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
};

export const fetchOfferById = async (offerId: string): Promise<OfferData> => {
  const { data } = await axios.get(`${BASE_URL}offers/`, { params: { offer_id: offerId } });
  return data?.data ?? data;
};

export const createOfferSingleData = async (payload: OfferSinglePayload) => {
  const { data } = await axios.post(`${BASE_URL}offers/`, payload);
  return data;
};

export const updateOffer = async (
  payload: Partial<OfferSinglePayload> & { offer_id: string }
) => {
  const { data } = await axios.put(`${BASE_URL}offers/`, payload);
  return data;
};

export const deleteOffer = async (offerId: string) => {
  const { data } = await axios.delete(`${BASE_URL}offers/`, { params: { offer_id: offerId } });
  return data;
};

export const fetchOfferProducts = async (offerId?: string): Promise<any[]> => {
  const params = offerId ? { offer_id: offerId } : {};
  const { data } = await axios.get(`${BASE_URL}offer-products/`, { params });
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
};

export const createOfferProducts = async (payload: OfferProductsPayload) => {
  const { data } = await axios.post(`${BASE_URL}offer-products/`, payload);
  return data;
};

export const deleteOfferProducts = async (offerId: string) => {
  const { data } = await axios.delete(`${BASE_URL}offer-products/`, {
    params: { offer_id: offerId },
  });
  return data;
};

/**
 * 2-step offer save:
 *   1. Create the OfferSingleData summary row
 *   2. Insert OfferProducts rows
 *   Rolls back the summary row if the second step fails.
 */
export const saveOfferInTwoSteps = async (
  productsPayload: OfferProductsPayload,
  singlePayload: OfferSinglePayload
) => {
  const singleRes = await createOfferSingleData(singlePayload);
  try {
    const productsRes = await createOfferProducts(productsPayload);
    return { productsRes, singleRes };
  } catch (err) {
    try {
      await deleteOffer(singlePayload.offer_id);
    } catch {
      /* ignore rollback errors */
    }
    throw err;
  }
};

export const getOfferErrorMessage = (err: unknown): string => {
  if (axios.isAxiosError(err)) {
    const httpStatus = err.response?.status;
    const call = `${(err.config?.method ?? "").toUpperCase()} ${err.config?.url ?? ""}`.trim();
    if (!err.response) return "Cannot reach the server. Is Django running on port 8000?";
    if (httpStatus === 404) return `API not found (404): ${call}. Add this URL in urls.py.`;
    const responseData = err.response.data;
    if (typeof responseData === "string" && responseData.trim().startsWith("<")) {
      return `Server error (${httpStatus}) on ${call}. Check the Django console for details.`;
    }
    if (responseData && typeof responseData === "object" && "message" in responseData) {
      return String((responseData as Record<string, unknown>).message);
    }
  }
  return getApiErrorMessage(err);
};
