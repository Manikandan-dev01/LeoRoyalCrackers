import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Box, CircularProgress, Typography } from "@mui/material";
import { useAuth } from "../context/AuthContext";
import AdminLayout from "../layouts/AdminLayout";

interface AdminRouteProps {
  children?: React.ReactNode;
}

/**
 * Route guard that only permits authenticated Admin users to access.
 * Wraps authorized Admin screens with AdminLayout.
 * Unauthenticated users are redirected to /admin/login.
 */
export const AdminRoute: React.FC<AdminRouteProps> = ({ children }) => {
  const { isAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
          bgcolor: "#0d0604",
          gap: 2,
        }}
      >
        <CircularProgress size={36} sx={{ color: "#ea580c" }} />
        <Typography sx={{ color: "#facc15", fontSize: "0.9rem", fontWeight: 600 }}>
          Verifying Admin Authorization...
        </Typography>
      </Box>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <AdminLayout>{children}</AdminLayout>;
};

export default AdminRoute;
