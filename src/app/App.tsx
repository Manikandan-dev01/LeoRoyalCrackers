import React from "react";
import { BrowserRouter as Router } from "react-router-dom";
import { CssBaseline } from "@mui/material";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import QueryProvider from "./providers/QueryProvider";
import AuthProvider from "./providers/AuthProvider";
import AppRoutes from "./routes/AppRoutes";
import { LanguageProvider } from "../context/LanguageContext";
import { CustomerProvider } from "../context/CustomerContext";
import { ShopStatusProvider } from "../context/ShopStatusContext";

const App: React.FC = () => (
  <QueryProvider>
    <LanguageProvider>
      <CustomerProvider>
        <ShopStatusProvider>
          <AuthProvider>
            <Router>
              <CssBaseline />
              <ToastContainer
                position="top-right"
                autoClose={2800}
                limit={4}
                newestOnTop
                closeOnClick
                pauseOnHover
                draggable
                theme="light"
                toastClassName="leo-toast"
              />
              <AppRoutes />
            </Router>
          </AuthProvider>
        </ShopStatusProvider>
      </CustomerProvider>
    </LanguageProvider>
  </QueryProvider>
);

export default App;
