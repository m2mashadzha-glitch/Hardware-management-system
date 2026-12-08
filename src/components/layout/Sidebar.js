import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Package, Warehouse, Truck, ShoppingCart,
  Users, UserCog, Building2, DollarSign, BarChart3, Bell,
  ScanBarcode, RotateCcw, Tag, MapPin, CreditCard, FileText,
  Settings, LogOut, Wrench,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { PERMISSIONS } from '../../utils/constants';

const NAV_ITEMS = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', permission: PERMISSIONS.dashboard },
  { path: '/products', icon: Package, label: 'Products', permission: PERMISSIONS.products },
  { path: '/inventory', icon: Warehouse, label: 'Inventory', permission: PERMISSIONS.inventory },
  { path: '/suppliers', icon: Truck, label: 'Suppliers', permission: PERMISSIONS.suppliers },
  { path: '/purchases', icon: ShoppingCart, label: 'Purchases', permission: PERMISSIONS.purchases },
  { path: '/sales', icon: DollarSign, label: 'Sales / POS', permission: PERMISSIONS.sales },
  { path: '/customers', icon: Users, label: 'Customers', permission: PERMISSIONS.customers },
  { path: '/employees', icon: UserCog, label: 'Employees', permission: PERMISSIONS.employees },
  { path: '/branches', icon: Building2, label: 'Branches', permission: PERMISSIONS.branches },
  { path: '/financial', icon: DollarSign, label: 'Financial', permission: PERMISSIONS.financial },
  { path: '/reports', icon: BarChart3, label: 'Reports', permission: PERMISSIONS.reports },
  { path: '/notifications', icon: Bell, label: 'Notifications', permission: PERMISSIONS.notifications },
  { path: '/barcode', icon: ScanBarcode, label: 'Barcode', permission: PERMISSIONS.barcode },
  { path: '/returns', icon: RotateCcw, label: 'Returns', permission: PERMISSIONS.returns },
  { path: '/pricing', icon: Tag, label: 'Pricing', permission: PERMISSIONS.pricing },
  { path: '/delivery', icon: MapPin, label: 'Delivery', permission: PERMISSIONS.delivery },
  { path: '/credit', icon: CreditCard, label: 'Credit Sales', permission: PERMISSIONS.credit },
  { path: '/documents', icon: FileText, label: 'Documents', permission: PERMISSIONS.documents },
  { path: '/users', icon: Users, label: 'User Management', permission: PERMISSIONS.users },
  { path: '/settings', icon: Settings, label: 'Settings', permission: PERMISSIONS.settings },
];

const Sidebar = ({ collapsed, onToggle }) => {
  const { user, hasPermission, logout } = useAuth();
  const { logActivity } = useStore();

  const visibleItems = NAV_ITEMS.filter((item) => hasPermission(item.permission));

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-brand">
        <Wrench className="brand-icon" size={28} />
        {!collapsed && (
          <div className="brand-text">
            <span className="brand-name">Saviour</span>
            <span className="brand-sub">Hardware Store</span>
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        {visibleItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            title={item.label}
          >
            <item.icon size={20} />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        {!collapsed && user && (
          <div className="user-info">
            <span className="user-name">{user.name}</span>
            <span className="user-role">{user.role}</span>
          </div>
        )}
        <button className="nav-item logout-btn" onClick={() => logout(logActivity)} title="Logout">
          <LogOut size={20} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
