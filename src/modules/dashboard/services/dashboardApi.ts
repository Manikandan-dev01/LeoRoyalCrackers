/**
 * src/modules/dashboard/services/dashboardApi.ts
 * Dedicated API service for Dashboard aggregations and metrics
 */

export { fetchProducts } from "../../products/services/productsApi";
export { fetchPendingCustomers, fetchCompletedCustomers } from "../../customers/services/customersApi";
export { fetchShopStatus, updateShopStatus } from "../../products/services/productsApi";
