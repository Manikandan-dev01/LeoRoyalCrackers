/**
 * src/config/api.ts
 *
 * Centralized API configuration.
 * The base URL is read from the Vite environment variable VITE_API_BASE_URL.
 * During development, Vite will read from the .env file (see .env.example).
 *
 * Usage:
 *   import { BASE_URL } from "@/config/api";
 */

export const BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/";
