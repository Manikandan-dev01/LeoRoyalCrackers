/**
 * src/utils/toast.ts
 *
 * Centralized reusable Toast notification utility for the entire project.
 * Uses react-toastify with sleek custom glass-card styling defined in src/index.css.
 */

import { toast, type ToastOptions } from "react-toastify";

const defaultOptions: ToastOptions = {
  position: "top-right",
  autoClose: 3000,
  hideProgressBar: false,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true,
  theme: "colored",
  style: {
    fontFamily: "'Poppins', sans-serif",
    fontSize: "0.9rem",
    borderRadius: "10px",
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.15)",
  },
};

/**
 * Display a Success Toast notification.
 */
export const showSuccessToast = (message: string, options?: ToastOptions) => {
  return toast.success(message, { ...defaultOptions, ...options });
};

/**
 * Display an Error Toast notification.
 */
export const showErrorToast = (message: string, options?: ToastOptions) => {
  return toast.error(message, { ...defaultOptions, ...options });
};

/**
 * Display a Warning Toast notification.
 */
export const showWarningToast = (message: string, options?: ToastOptions) => {
  return toast.warning(message, { ...defaultOptions, ...options });
};

/**
 * Display an Information Toast notification.
 */
export const showInfoToast = (message: string, options?: ToastOptions) => {
  return toast.info(message, { ...defaultOptions, ...options });
};

// ---------------------------------------------------------------------------
// Standard CRUD Toast helpers
// ---------------------------------------------------------------------------

export const showInsertSuccess = (message = "Record inserted successfully.") =>
  showSuccessToast(message);

export const showInsertError = (message = "Failed to insert record.") =>
  showErrorToast(message);

export const showUpdateSuccess = (message = "Record updated successfully.") =>
  showSuccessToast(message);

export const showUpdateError = (message = "Failed to update record.") =>
  showErrorToast(message);

export const showDeleteSuccess = (message = "Record deleted successfully.") =>
  showSuccessToast(message);

export const showDeleteError = (message = "Failed to delete record.") =>
  showErrorToast(message);

export default {
  success: showSuccessToast,
  error: showErrorToast,
  warning: showWarningToast,
  info: showInfoToast,
  insertSuccess: showInsertSuccess,
  insertError: showInsertError,
  updateSuccess: showUpdateSuccess,
  updateError: showUpdateError,
  deleteSuccess: showDeleteSuccess,
  deleteError: showDeleteError,
};
