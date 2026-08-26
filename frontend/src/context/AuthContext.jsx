import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('aru_user');
    const storedToken = localStorage.getItem('aru_token');
    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const authData = res.data;
    localStorage.setItem('aru_token', authData.token);
    localStorage.setItem('aru_user', JSON.stringify(authData));
    setUser(authData);
    return authData;
  };

  const loginStep1 = async (email, password) => {
    const res = await api.post('/auth/login/step1', { email, password });
    return res.data;
  };

  const loginStep2 = async (email, otpCode) => {
    const res = await api.post('/auth/login/step2', { email, otpCode });
    const authData = res.data;
    localStorage.setItem('aru_token', authData.token);
    localStorage.setItem('aru_user', JSON.stringify(authData));
    setUser(authData);
    return authData;
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register', formData);
    const authData = res.data;
    localStorage.setItem('aru_token', authData.token);
    localStorage.setItem('aru_user', JSON.stringify(authData));
    setUser(authData);
    return authData;
  };

  const seedDev = async () => {
    await api.post('/dev/seed');
  };

  const logout = () => {
    localStorage.removeItem('aru_token');
    localStorage.removeItem('aru_user');
    setUser(null);
  };

  const hasRole = (role) => {
    if (!user || !user.roles) return false;
    return user.roles.includes(role);
  };

  return (
    <AuthContext.Provider value={{ user, login, loginStep1, loginStep2, register, logout, hasRole, seedDev, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
