import React, { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Loader from "../../components/common/Loader/Loader";
import AdminRoute from "../../routes/AdminRoute";
import { useCustomer } from "../../context/CustomerContext";
import { fetchShopStatus } from "../../modules/products/services/productsApi";

// Feature pages
import GetStart from "../../modules/auth/pages/GetStart";
import Login from "../../modules/auth/pages/Login";
import SignUp from "../../modules/auth/pages/SignUp";
import CloseSession from "../../modules/auth/pages/CloseSession";
import Home from "../../modules/dashboard/pages/Home";
import About from "../../modules/dashboard/pages/About";
import Productdetails from "../../modules/products/pages/Productdetails";
import CustomerDetails from "../../modules/customers/pages/CustomerDetails";
import AddOffers from "../../modules/offers/pages/AddOffers";
import InvoiceDetails from "../../modules/invoices/pages/InvoiceDetails";
import CustomerWelcome from "../../modules/customer/pages/CustomerWelcome";
import CustomerProducts from "../../modules/customer/pages/CustomerProducts";
import CustomerOrders from "../../modules/customer/pages/CustomerOrders";

const CustomerWelcomeGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { hasCustomerProfile } = useCustomer();
  if (!hasCustomerProfile) {
    return <CustomerWelcome />;
  }
  return <>{children}</>;
};

const CustomerHomeRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isShopOpen, setIsShopOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const data = await fetchShopStatus();
        if (data && data.length > 0) {
          setIsShopOpen(data[0].ShopFlag === 1);
        } else {
          setIsShopOpen(true);
        }
      } catch (error) {
        console.error("Error fetching shop status:", error);
        setIsShopOpen(true);
      }
    };
    checkStatus();
  }, []);

  if (isShopOpen === null) {
    return <Loader fullScreen message="Loading store..." />;
  }

  return isShopOpen ? <>{children}</> : <CloseSession />;
};

const AppRoutes: React.FC = () => (
  <Routes>
    {/* 1. Customer Public Routes (Welcome gate checks localStorage customerDetails) */}
    <Route path="/" element={<CustomerWelcomeGate><CustomerHomeRoute><Home /></CustomerHomeRoute></CustomerWelcomeGate>} />
    <Route path="/home" element={<CustomerWelcomeGate><CustomerHomeRoute><Home /></CustomerHomeRoute></CustomerWelcomeGate>} />
    <Route path="/products" element={<CustomerWelcomeGate><CustomerProducts /></CustomerWelcomeGate>} />
    <Route path="/orders" element={<CustomerWelcomeGate><CustomerOrders /></CustomerWelcomeGate>} />
    <Route path="/welcome" element={<CustomerWelcome />} />

    {/* 2. Admin GetStart Landing */}
    <Route path="/admin" element={<GetStart />} />
    <Route path="/admin/" element={<GetStart />} />
    <Route path="/Admin" element={<GetStart />} />
    <Route path="/Admin/" element={<GetStart />} />
    <Route path="/getstart" element={<GetStart />} />
    <Route path="/admin/getstart" element={<GetStart />} />

    {/* 3. Admin Authentication */}
    <Route path="/admin/login" element={<Login />} />
    <Route path="/Admin/Login" element={<Login />} />
    <Route path="/Admin/login" element={<Login />} />
    <Route path="/login" element={<Login />} />
    <Route path="/Login" element={<Login />} />
    <Route path="/admin/signup" element={<SignUp />} />
    <Route path="/Admin/SignUp" element={<SignUp />} />
    <Route path="/Admin/signup" element={<SignUp />} />
    <Route path="/signup" element={<SignUp />} />
    <Route path="/SignUp" element={<SignUp />} />
    <Route path="/Signup" element={<SignUp />} />

    {/* 4. Protected Admin Home */}
    <Route path="/admin/home" element={<AdminRoute><Home /></AdminRoute>} />

    {/* 5. Protected Admin-Only Routes */}
    <Route path="/productdetails" element={<AdminRoute><Productdetails /></AdminRoute>} />
    <Route path="/admin/productdetails" element={<AdminRoute><Productdetails /></AdminRoute>} />
    <Route path="/Customer" element={<AdminRoute><CustomerDetails /></AdminRoute>} />
    <Route path="/customer" element={<AdminRoute><CustomerDetails /></AdminRoute>} />
    <Route path="/admin/customer" element={<AdminRoute><CustomerDetails /></AdminRoute>} />
    <Route path="/invoice" element={<AdminRoute><InvoiceDetails /></AdminRoute>} />
    <Route path="/admin/invoice" element={<AdminRoute><InvoiceDetails /></AdminRoute>} />
    <Route path="/addoffers" element={<AdminRoute><AddOffers /></AdminRoute>} />
    <Route path="/admin/addoffers" element={<AdminRoute><AddOffers /></AdminRoute>} />
    <Route path="/CloseSession" element={<AdminRoute><CloseSession /></AdminRoute>} />
    <Route path="/admin/CloseSession" element={<AdminRoute><CloseSession /></AdminRoute>} />

    {/* About Page */}
    <Route path="/about" element={<CustomerWelcomeGate><About /></CustomerWelcomeGate>} />
    <Route path="/admin/about" element={<About />} />
    <Route path="/About" element={<About />} />
    <Route path="/Admin/About" element={<About />} />

    {/* Fallback */}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default AppRoutes;
