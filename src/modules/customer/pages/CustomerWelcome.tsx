import React from "react";
import AuthCard from "../../auth/pages/AuthCard";

interface CustomerWelcomeProps {
  onComplete?: () => void;
}

const CustomerWelcome: React.FC<CustomerWelcomeProps> = () => (
  <AuthCard initialMode="customer" />
);

export default CustomerWelcome;
