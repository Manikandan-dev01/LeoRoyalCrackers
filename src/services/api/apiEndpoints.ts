export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "Student/login/",
    SIGNUP: "Student/signup/",
    VERIFY: "Student/verify/",
  },
  SHOP: {
    STATUS: "ShopStatus/",
  },
  PRODUCTS: {
    LIST: "Products/",
  },
  CUSTOMERS: {
    PENDING: "Customers/pending/",
    COMPLETED: "Customers/completed/",
  },
  OFFERS: {
    LIST: "Offers/",
  },
} as const;
