import React, { createContext, useState, useEffect, useContext } from 'react';
import { usersAPI } from '../api/users';

export const AuthContext = createContext();

// Custom Hook for easy use
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('regular'); // Current view

  // Check for token when app starts
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchUserInfo();
    } else {
      setLoading(false);
    }
  }, []);

  // Fetch user information
  const fetchUserInfo = async () => {
    try {
      const res = await usersAPI.getMe();
      setUser(res.data);
      // Set default view based on user role
      setCurrentView('regular');
    } catch (error) {
      console.error('Failed to fetch user info:', error);
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // Login
  const login = async (token) => {
    localStorage.setItem('token', token);
    await fetchUserInfo();
  };

  // Logout
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setCurrentView('regular');
  };

  // Switch view
  const switchView = (view) => {
    // Verify user has permission to switch to this view
    const allowedViews = getAvailableViews(user?.role);
    if (allowedViews.includes(view)) {
      setCurrentView(view);
    }
  };

  // Get available views based on role
  const getAvailableViews = (role) => {
    const viewsByRole = {
      regular: ['regular'],
      cashier: ['regular', 'cashier'],
      manager: ['regular', 'cashier', 'manager'],
      superuser: ['regular', 'cashier', 'manager', 'superuser'],
    };
    return viewsByRole[role] || ['regular'];
  };

  // Check if user has specified permission
  const hasRole = (requiredRole) => {
    if (!user) return false;
    const roleHierarchy = { regular: 0, cashier: 1, manager: 2, superuser: 3 };
    return roleHierarchy[user.role] >= roleHierarchy[requiredRole];
  };

  const value = {
    user,
    loading,
    currentView,
    login,
    logout,
    fetchUserInfo,
    switchView,
    getAvailableViews,
    hasRole,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

