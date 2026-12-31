import React from "react";
import { BrowserRouter as Router } from "react-router-dom";
import { CssBaseline } from "@mui/material";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import QueryProvider from "./providers/QueryProvider";
import AuthProvider from "./providers/AuthProvider";
import AppRoutes from "./routes/AppRoutes";

const App: React.FC = () => (
  <QueryProvider>
    <AuthProvider>
      <Router>
        <CssBaseline />
        <ToastContainer
          position="top-right"
          autoClose={3000}
          limit={4}
          newestOnTop
          closeOnClick
          pauseOnHover
          draggable
          theme="colored"
        />
        <AppRoutes />
      </Router>
    </AuthProvider>
  </QueryProvider>
);

export default App;
