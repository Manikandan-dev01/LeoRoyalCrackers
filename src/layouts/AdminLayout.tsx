/**
 * src/layouts/AdminLayout.tsx
 *
 * Common Admin Layout component that wraps all Admin screens.
 * Automatically injects the Leo Royal Crackers Scroll Spinner (bottom-left)
 * and Back-to-Top button (bottom-right) on every Admin screen.
 */

import React from "react";
import AdminScrollControls from "../components/AdminScrollControls";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  return (
    <>
      {children}
      <AdminScrollControls />
    </>
  );
};

export default AdminLayout;
