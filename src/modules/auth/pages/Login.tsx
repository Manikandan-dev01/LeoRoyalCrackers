import React from "react";
import AuthCard from "./AuthCard";

export interface LoginResponse {
  message: string;
  token?: string;
  user_details?: {
    id: number;
    name: string;
    age: number;
    gender: string;
  };
}

const Login: React.FC = () => <AuthCard initialMode="login" />;

export default Login;
