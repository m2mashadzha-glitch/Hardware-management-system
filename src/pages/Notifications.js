import React from 'react';
import { Bell, Check } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PageHeader } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { formatDateTime } from '../utils/formatters';

const Notifications = () => {
  const { store, update } = useStore();

  const markRead = (id) => {
    update((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => n.id === id ? { ...n, read: true } : n),
    }));
  };

  const markAllRead = () => {
    update((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const typeVariant = { low_stock: 'warning', out_of_stock: 'danger', purchase: 'info', payment: 'warning', system: 'default' };

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={`${store.notifications.filter((n) => !n.read).length} unread notifications`}
        actions={<button className="btn btn-secondary" onClick={markAllRead}><Check size={18} /> Mark All Read</button>}
      />

      <div className="notifications-list">
        {store.notifications.length === 0 ? (
          <Card><p className="text-muted text-center">No notifications</p></Card>
        ) : (
          store.notifications.map((n) => (
            <div key={n.id} className={`notification-item ${n.read ? 'read' : 'unread'}`} onClick={() => markRead(n.id)}>
              <div className="notification-icon"><Bell size={20} /></div>
              <div className="notification-content">
                <div className="notification-header">
                  <strong>{n.title}</strong>
                  <Badge variant={typeVariant[n.type] || 'default'}>{n.type?.replace(/_/g, ' ')}</Badge>
                </div>
                <p>{n.message}</p>
                <span className="notification-time">{formatDateTime(n.createdAt)}</span>
              </div>
              {!n.read && <span className="unread-dot" />}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;
