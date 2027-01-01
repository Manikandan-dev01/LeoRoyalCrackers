import React from "react";
import { useLocation } from "react-router-dom";
import AuthCard from "./AuthCard";
import Navbar from "../../dashboard/components/Navbar";

const SignUp: React.FC = () => {
  const location = useLocation();
  const isAdminSignup = location.pathname.toLowerCase().startsWith("/admin/signup");

  if (isAdminSignup) {
    return (
      <>
        <Navbar />
        <div style={{ paddingTop: "60px" }}>
          <AuthCard initialMode="signup" />
        </div>
      </>
    );
  }

  return <AuthCard initialMode="signup" />;
};

export default SignUp;
