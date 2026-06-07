import React, { createContext, useContext, useState, useEffect } from 'react';
import { getSession, saveSession as persistSession, clearSession as removeSession } from '../utils/auth';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loadSession = async () => {
      const session = await getSession();
      setToken(session.token);
      setUser(session.user);
      setLoading(false);
    };
    loadSession();
  }, []);

  const login = async (jwtToken, userData) => {
    await persistSession(jwtToken, userData);
    setToken(jwtToken);
    setUser(userData);
  };

  const logout = async () => {
    await removeSession();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ loading, token, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider');
  }
  return context;
};
