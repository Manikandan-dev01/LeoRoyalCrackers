import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";
import { BASE_URL } from "../config/api";

export interface AdminUser {
  id: number;
  name: string;
  age?: number;
  gender?: string;
  role: "admin";
}

interface AuthContextType {
  user: AdminUser | null;
  token: string | null;
  isAdmin: boolean;
  isLoading: boolean;
  login: (userData: any, token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  isAdmin: false,
  isLoading: true,
  login: () => {},
  logout: () => {},
});

const TOKEN_KEY = "leo_admin_token";
const USER_KEY = "leo_admin_user";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(() => {
    try {
      const stored = localStorage.getItem(USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => {
    const saved = localStorage.getItem(TOKEN_KEY);
    if (saved) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${saved}`;
    }
    return saved;
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Configure axios authorization header
  const setAxiosToken = (authToken: string | null) => {
    if (authToken) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${authToken}`;
    } else {
      delete axios.defaults.headers.common["Authorization"];
    }
  };

  // Axios request interceptor: ensure EVERY outgoing request carries the Bearer token
  useEffect(() => {
    const requestInterceptor = axios.interceptors.request.use(
      (config) => {
        const storedToken = localStorage.getItem(TOKEN_KEY);
        if (storedToken) {
          config.headers = config.headers || {};
          config.headers.Authorization = `Bearer ${storedToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    return () => {
      axios.interceptors.request.eject(requestInterceptor);
    };
  }, []);

  // On mount: validate existing token with backend
  useEffect(() => {
    const verifySession = async () => {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      if (!savedToken) {
        setAxiosToken(null);
        setUser(null);
        setToken(null);
        setIsLoading(false);
        return;
      }

      setAxiosToken(savedToken);

      try {
        const { data } = await axios.get(`${BASE_URL}Student/verify/`);
        if (data && data.valid && data.user) {
          setUser(data.user);
          setToken(savedToken);
        } else {
          // Token explicitly invalid from backend
          logout();
        }
      } catch (err: any) {
        // Only logout if backend explicitly returned 401 Unauthorized for the token
        if (err.response?.status === 401) {
          console.warn("Session verification failed, logging out admin:", err);
          logout();
        } else {
          // Network hiccup or server starting up: retain session from localStorage
          console.warn("Session verification check error (server offline/network):", err);
        }
      } finally {
        setIsLoading(false);
      }
    };

    verifySession();
  }, []);

  // Axios response interceptor for handling 401 Unauthorized
  useEffect(() => {
    const responseInterceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const url = error.config?.url || "";
        // Trigger automatic logout only if the verification endpoint itself returned 401
        // (to prevent transient endpoint errors from terminating a valid admin session)
        if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY) && url.includes("verify")) {
          logout();
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, []);

  const login = (userData: any, authToken: string) => {
    const adminObj: AdminUser = {
      id: userData.id,
      name: userData.name,
      age: userData.age,
      gender: userData.gender,
      role: "admin",
    };
    setUser(adminObj);
    setToken(authToken);
    setAxiosToken(authToken);
    setIsLoading(false);
    localStorage.setItem(USER_KEY, JSON.stringify(adminObj));
    localStorage.setItem(TOKEN_KEY, authToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setAxiosToken(null);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("user");
  };

  const isAdmin = Boolean(user && user.role === "admin" && token);

  return (
    <AuthContext.Provider value={{ user, token, isAdmin, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
