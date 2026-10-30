import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../../types';
import { authApi } from '../../services/authApi';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (data: { employee_code: string; full_name: string; email: string; password: string; department_id?: number; title?: string }) => Promise<void>;
  logout: () => void;
  hasRole: (allowedRoles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('streamage_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('streamage_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const verifyUser = async () => {
      if (token) {
        try {
          const freshUser = await authApi.getMe();
          setUser(freshUser);
          localStorage.setItem('streamage_user', JSON.stringify(freshUser));
        } catch (err) {
          console.error("Session verification failed", err);
          logout();
        }
      }
      setIsLoading(false);
    };
    verifyUser();
  }, [token]);

  const login = async (identifier: string, password: string) => {
    const data = await authApi.login(identifier, password);
    setToken(data.access_token);
    setUser(data.user);
    localStorage.setItem('streamage_token', data.access_token);
    localStorage.setItem('streamage_user', JSON.stringify(data.user));
  };

  const register = async (data: { employee_code: string; full_name: string; email: string; password: string; department_id?: number; title?: string }) => {
    await authApi.register(data);
    // Auto-login after registration
    await login(data.email, data.password);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('streamage_token');
    localStorage.removeItem('streamage_user');
  };

  const hasRole = (allowedRoles: UserRole[]): boolean => {
    if (!user) return false;
    return allowedRoles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
