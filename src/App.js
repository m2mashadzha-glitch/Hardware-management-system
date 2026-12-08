import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './App.css';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Inventory from './pages/Inventory';
import Suppliers from './pages/Suppliers';
import Purchases from './pages/Purchases';
import Sales from './pages/Sales';
import Customers from './pages/Customers';
import Employees from './pages/Employees';
import Branches from './pages/Branches';
import Financial from './pages/Financial';
import Reports from './pages/Reports';
import Notifications from './pages/Notifications';
import Barcode from './pages/Barcode';
import Returns from './pages/Returns';
import Pricing from './pages/Pricing';
import Delivery from './pages/Delivery';
import Credit from './pages/Credit';
import Documents from './pages/Documents';
import Users from './pages/Users';
import Settings from './pages/Settings';
import CustomerPortal from './pages/CustomerPortal';
import PublicCatalog from './pages/PublicCatalog';
import { PERMISSIONS, ROLES } from './utils/constants';

function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<PublicCatalog />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Login />} />
            <Route path="/forgot-password" element={<Login />} />
            <Route path="/customer" element={<ProtectedRoute requiredRole={ROLES.CUSTOMER}><CustomerPortal /></ProtectedRoute>} />
            <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route path="/dashboard" element={<ProtectedRoute permission={PERMISSIONS.dashboard}><Dashboard /></ProtectedRoute>} />
              <Route path="products" element={<ProtectedRoute permission={PERMISSIONS.products}><Products /></ProtectedRoute>} />
              <Route path="inventory" element={<ProtectedRoute permission={PERMISSIONS.inventory}><Inventory /></ProtectedRoute>} />
              <Route path="suppliers" element={<ProtectedRoute permission={PERMISSIONS.suppliers}><Suppliers /></ProtectedRoute>} />
              <Route path="purchases" element={<ProtectedRoute permission={PERMISSIONS.purchases}><Purchases /></ProtectedRoute>} />
              <Route path="sales" element={<ProtectedRoute permission={PERMISSIONS.sales}><Sales /></ProtectedRoute>} />
              <Route path="customers" element={<ProtectedRoute permission={PERMISSIONS.customers}><Customers /></ProtectedRoute>} />
              <Route path="employees" element={<ProtectedRoute permission={PERMISSIONS.employees}><Employees /></ProtectedRoute>} />
              <Route path="branches" element={<ProtectedRoute permission={PERMISSIONS.branches}><Branches /></ProtectedRoute>} />
              <Route path="financial" element={<ProtectedRoute permission={PERMISSIONS.financial}><Financial /></ProtectedRoute>} />
              <Route path="reports" element={<ProtectedRoute permission={PERMISSIONS.reports}><Reports /></ProtectedRoute>} />
              <Route path="notifications" element={<ProtectedRoute permission={PERMISSIONS.notifications}><Notifications /></ProtectedRoute>} />
              <Route path="barcode" element={<ProtectedRoute permission={PERMISSIONS.barcode}><Barcode /></ProtectedRoute>} />
              <Route path="returns" element={<ProtectedRoute permission={PERMISSIONS.returns}><Returns /></ProtectedRoute>} />
              <Route path="pricing" element={<ProtectedRoute permission={PERMISSIONS.pricing}><Pricing /></ProtectedRoute>} />
              <Route path="delivery" element={<ProtectedRoute permission={PERMISSIONS.delivery}><Delivery /></ProtectedRoute>} />
              <Route path="credit" element={<ProtectedRoute permission={PERMISSIONS.credit}><Credit /></ProtectedRoute>} />
              <Route path="documents" element={<ProtectedRoute permission={PERMISSIONS.documents}><Documents /></ProtectedRoute>} />
              <Route path="users" element={<ProtectedRoute permission={PERMISSIONS.users}><Users /></ProtectedRoute>} />
              <Route path="settings" element={<ProtectedRoute permission={PERMISSIONS.settings}><Settings /></ProtectedRoute>} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </StoreProvider>
    </AuthProvider>
  );
}

export default App;
