import React, { createContext, useCallback, useContext, useState } from "react";
import {
  clearCustomerDetails,
  getCustomerDetails,
  saveCustomerDetails,
  type CustomerDetails,
} from "../utils/customerStorage";

interface CustomerContextType {
  customer: CustomerDetails | null;
  hasCustomerProfile: boolean;
  updateCustomer: (details: CustomerDetails) => CustomerDetails;
  clearCustomer: () => void;
}

const CustomerContext = createContext<CustomerContextType>({
  customer: null,
  hasCustomerProfile: false,
  updateCustomer: (details) => details,
  clearCustomer: () => {},
});

export const CustomerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customer, setCustomer] = useState<CustomerDetails | null>(() => getCustomerDetails());

  const updateCustomer = useCallback((details: CustomerDetails) => {
    const saved = saveCustomerDetails(details);
    setCustomer(saved);
    return saved;
  }, []);

  const clearCustomer = useCallback(() => {
    clearCustomerDetails();
    setCustomer(null);
  }, []);

  return (
    <CustomerContext.Provider
      value={{
        customer,
        hasCustomerProfile: Boolean(customer?.customerName && customer?.customerPhoneNumber),
        updateCustomer,
        clearCustomer,
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
};

export const useCustomer = () => useContext(CustomerContext);
