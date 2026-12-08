import React from 'react';

export const StatCard = ({ title, value, subtitle, icon: Icon, color = 'blue', trend }) => (
  <div className={`stat-card stat-${color}`}>
    <div className="stat-content">
      <span className="stat-title">{title}</span>
      <span className="stat-value">{value}</span>
      {subtitle && <span className="stat-subtitle">{subtitle}</span>}
      {trend !== undefined && (
        <span className={`stat-trend ${trend >= 0 ? 'positive' : 'negative'}`}>
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
        </span>
      )}
    </div>
    {Icon && (
      <div className="stat-icon">
        <Icon size={28} />
      </div>
    )}
  </div>
);

export const Card = ({ title, children, actions, className = '' }) => (
  <div className={`card ${className}`}>
    {(title || actions) && (
      <div className="card-header">
        {title && <h3 className="card-title">{title}</h3>}
        {actions && <div className="card-actions">{actions}</div>}
      </div>
    )}
    <div className="card-body">{children}</div>
  </div>
);

export const Badge = ({ children, variant = 'default' }) => (
  <span className={`badge badge-${variant}`}>{children}</span>
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="empty-state">
    {Icon && <Icon size={48} strokeWidth={1.5} />}
    <h3>{title}</h3>
    {description && <p>{description}</p>}
    {action}
  </div>
);
