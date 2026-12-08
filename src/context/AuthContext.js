import React, { createContext, useContext, useState, useCallback } from 'react';
import { ROLE_PERMISSIONS } from '../utils/constants';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem('hw_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const login = useCallback((username, password, users, logActivity) => {
    const found = users.find(
      (u) => u.username === username && u.password === password && u.isActive
    );
    if (!found) return { success: false, error: 'Invalid username or password' };
    const { password: _, ...safeUser } = found;
    setUser(safeUser);
    sessionStorage.setItem('hw_user', JSON.stringify(safeUser));
    logActivity(found.id, 'User logged in', 'Auth', `${found.name} logged in`);
    return { success: true, user: safeUser };
  }, []);

  const logout = useCallback((logActivity) => {
    if (user) logActivity(user.id, 'User logged out', 'Auth', `${user.name} logged out`);
    setUser(null);
    sessionStorage.removeItem('hw_user');
  }, [user]);

  const changePassword = useCallback((currentPassword, newPassword, updateUser) => {
    if (!user) return { success: false, error: 'Not authenticated' };
    if (currentPassword !== user.password) {
      return { success: false, error: 'Current password is incorrect' };
    }
    updateUser(user.id, { password: newPassword });
    const updated = { ...user, password: newPassword };
    setUser(updated);
    sessionStorage.setItem('hw_user', JSON.stringify(updated));
    return { success: true };
  }, [user]);

  const hasPermission = useCallback((permission) => {
    if (!user) return false;
    const perms = ROLE_PERMISSIONS[user.role] || [];
    return perms.includes(permission);
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, login, logout, changePassword, hasPermission, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
