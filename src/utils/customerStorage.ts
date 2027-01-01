/**
 * src/utils/customerStorage.ts
 *
 * Reusable localStorage helper for Customer Welcome profile.
 * Strictly stores ONLY `customerName` and `customerPhoneNumber`
 * under the `customerDetails` key in localStorage.
 */

export interface CustomerDetails {
  customerName: string;
  customerPhoneNumber: string;
}

export const CUSTOMER_STORAGE_KEY = "customerDetails";

export const normalizePhoneNumber = (value: string): string =>
  value.replace(/\D/g, "").slice(0, 10);

export const isValidPhoneNumber = (value: string): boolean =>
  /^[6-9]\d{9}$/.test(normalizePhoneNumber(value)) ||
  /^\d{10}$/.test(normalizePhoneNumber(value));

export const getCustomerDetails = (): CustomerDetails | null => {
  try {
    const raw = localStorage.getItem(CUSTOMER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const name = typeof parsed?.customerName === "string" ? parsed.customerName.trim() : "";
    const phone =
      typeof parsed?.customerPhoneNumber === "string"
        ? normalizePhoneNumber(parsed.customerPhoneNumber)
        : "";
    if (!name || !isValidPhoneNumber(phone)) return null;
    return {
      customerName: name,
      customerPhoneNumber: phone,
    };
  } catch {
    return null;
  }
};

export const saveCustomerDetails = (details: CustomerDetails): CustomerDetails => {
  const sanitized: CustomerDetails = {
    customerName: details.customerName.trim(),
    customerPhoneNumber: normalizePhoneNumber(details.customerPhoneNumber),
  };
  try {
    localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
  return sanitized;
};

export const clearCustomerDetails = (): void => {
  try {
    localStorage.removeItem(CUSTOMER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
};
