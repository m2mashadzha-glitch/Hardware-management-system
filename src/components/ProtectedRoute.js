import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';

export const ProtectedRoute = ({ children, permission, requiredRole }) => {
  const { user, hasPermission } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={user.role === ROLES.CUSTOMER ? '/customer' : '/dashboard'} replace />;
  }
  if (permission && !hasPermission(permission)) {
    return <Navigate to={user.role === ROLES.CUSTOMER ? '/customer' : '/dashboard'} replace />;
  }
  return children;
};

export default ProtectedRoute;
