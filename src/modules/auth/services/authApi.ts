/**
 * src/modules/auth/services/authApi.ts
 * Dedicated API service for Authentication & User Registration
 */

import axios from "axios";
import { BASE_URL } from "../../../config/api";
import type { SignUpPayload, SignUpUser, LoginPayload, LoginResponse, ShopAuthPayload } from "../types";

export const signUpKeys = { all: ["signups"] as const };

/** Register a new admin user */
export const createSignUp = async (payload: SignUpPayload): Promise<{ message: string; data: SignUpUser }> => {
  const { data } = await axios.post(`${BASE_URL}Student/`, payload);
  return data;
};

/** Fetch all registered admin users for /admin/signup */
export const fetchSignUpUsers = async (): Promise<SignUpUser[]> => {
  const { data } = await axios.get(`${BASE_URL}Student/`);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.users)) return data.users;
  return [];
};

/** Admin Login – sends credentials to backend */
export const loginAdmin = async (payload: LoginPayload): Promise<LoginResponse> => {
  const { data } = await axios.get(`${BASE_URL}Student/`, {
    params: {
      name: payload.username,
      password: payload.password,
    },
  });
  return data;
};

/** Get Shop Status */
export const fetchShopStatus = async (): Promise<ShopAuthPayload[]> => {
  const { data } = await axios.get(`${BASE_URL}shop-auth/`);
  return Array.isArray(data) ? data : (data?.data || []);
};

/** Create Shop Status */
export const createShopStatus = async (payload: ShopAuthPayload) => {
  const { data } = await axios.post(`${BASE_URL}shop-auth/`, payload);
  return data;
};

/** Update Shop Status (Open=1, Closed=0) */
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

/** Error message helper */
export const getApiErrorMessage = (err: unknown): string => {
  const fallback = "Unable to complete request. Please try again.";
  if (!axios.isAxiosError(err)) return fallback;
  const responseData = err.response?.data;
  if (typeof responseData === "string") return responseData;
  if (responseData && typeof responseData === "object") {
    const first = Object.values(responseData as Record<string, unknown>)[0];
    if (Array.isArray(first) && typeof first[0] === "string") return first[0];
    if (typeof first === "string") return first;
  }
  return fallback;
};
