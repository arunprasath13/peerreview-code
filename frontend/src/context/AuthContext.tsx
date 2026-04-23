/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode
} from "react";
import api from "../services/api";
import type { AuthResponse, User } from "../types";

const decodeTokenUser = (token: string): User | null => {
  try {
    const [, payload] = token.split(".");

    if (!payload) {
      return null;
    }

    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const decoded = JSON.parse(atob(padded)) as User;

    if (
      typeof decoded.id === "string" &&
      typeof decoded.name === "string" &&
      typeof decoded.email === "string" &&
      (decoded.role === "user" || decoded.role === "reviewer")
    ) {
      return decoded;
    }

    return null;
  } catch {
    return null;
  }
};

interface AuthContextValue {
  user: User | null;
  login: (data: AuthResponse) => void;
  logout: () => void;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      return null;
    }

    const storedUser = localStorage.getItem("auth_user");

    if (!storedUser) {
      return decodeTokenUser(token);
    }

    try {
      return JSON.parse(storedUser) as User;
    } catch {
      return decodeTokenUser(token);
    }
  });
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      return;
    }

    const decodedUser = decodeTokenUser(token);

    if (decodedUser) {
      setUser(decodedUser);
    }

    api
      .get<User>("/auth/me")
      .then((res) => setUser(res.data))
      .catch(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("auth_user");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = (data: AuthResponse) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("auth_user", JSON.stringify(data.user));
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("auth_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
