import React from 'react';
import { Menu, Bell, Search } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Header = ({ onMenuToggle, sidebarCollapsed }) => {
  const { store } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const unreadCount = store.notifications.filter((n) => !n.read).length;

  return (
    <header className="header">
      <div className="header-left">
        <button className="menu-toggle" onClick={onMenuToggle}>
          <Menu size={22} />
        </button>
        <div className="header-search">
          <Search size={18} />
          <input type="text" placeholder="Quick search products, customers..." className="header-search-input" />
        </div>
      </div>
      <div className="header-right">
        <button className="header-btn notification-btn" onClick={() => navigate('/notifications')}>
          <Bell size={20} />
          {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
        </button>
        <div className="header-user">
          <div className="user-avatar">{user?.name?.charAt(0) || 'U'}</div>
          <div className="user-details">
            <span className="user-display-name">{user?.name}</span>
            <span className="user-display-role">{user?.role}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
