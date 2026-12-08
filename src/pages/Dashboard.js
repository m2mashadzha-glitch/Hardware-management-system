import React, { useMemo } from 'react';
import {
  DollarSign, Package, Users, Truck, AlertTriangle, ShoppingCart,
  TrendingUp, Box,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar,
} from 'recharts';
import { useStore } from '../context/StoreContext';
import { StatCard, Card, Badge } from '../components/common/Card';
import { DataTable } from '../components/common/Table';
import { PageHeader } from '../components/common/Table';
import { formatCurrency, formatDate } from '../utils/formatters';

const Dashboard = () => {
  const { store } = useStore();
  const { settings, products, customers, suppliers, sales, purchaseOrders } = store;

  const today = new Date().toISOString().split('T')[0];
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

  const stats = useMemo(() => {
    const todaySales = sales.filter((s) => s.saleDate === today && s.status === 'completed');
    const monthSales = sales.filter((s) => s.saleDate >= monthStart && s.status === 'completed');
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= p.reorderLevel);
    const outOfStock = products.filter((p) => p.stock === 0);
    const pendingPOs = purchaseOrders.filter((po) => po.status === 'pending');

    return {
      todayTotal: todaySales.reduce((sum, s) => sum + s.total, 0),
      monthTotal: monthSales.reduce((sum, s) => sum + s.total, 0),
      totalProducts: products.length,
      inStock: products.filter((p) => p.stock > 0).length,
      lowStock: lowStock.length,
      outOfStock: outOfStock.length,
      totalCustomers: customers.filter((c) => c.isActive).length,
      totalSuppliers: suppliers.filter((s) => s.isActive).length,
      pendingPOs: pendingPOs.length,
      lowStockItems: lowStock,
      outOfStockItems: outOfStock,
      recentSales: [...sales].sort((a, b) => b.saleDate.localeCompare(a.saleDate)).slice(0, 5),
    };
  }, [sales, products, customers, suppliers, purchaseOrders, today, monthStart]);

  const chartData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const daySales = sales.filter((s) => s.saleDate === dateStr && s.status === 'completed');
      days.push({
        date: d.toLocaleDateString('en-US', { weekday: 'short' }),
        revenue: daySales.reduce((sum, s) => sum + s.total, 0),
        orders: daySales.length,
      });
    }
    return days;
  }, [sales]);

  const categoryData = useMemo(() => {
    const cats = {};
    products.forEach((p) => {
      cats[p.category] = (cats[p.category] || 0) + p.stock * p.costPrice;
    });
    return Object.entries(cats).map(([name, value]) => ({ name, value: Math.round(value) }));
  }, [products]);

  const recentColumns = [
    { key: 'invoiceNumber', label: 'Invoice' },
    { key: 'customer', label: 'Customer', render: (row) => customers.find((c) => c.id === row.customerId)?.name || '—' },
    { key: 'total', label: 'Total', render: (row) => formatCurrency(row.total, settings.currency) },
    { key: 'paymentMethod', label: 'Payment' },
    { key: 'saleDate', label: 'Date', render: (row) => formatDate(row.saleDate) },
  ];

  return (
    <div className="dashboard">
      <PageHeader title="Dashboard" subtitle={`Welcome to ${settings.storeName}`} />

      <div className="stats-grid">
        <StatCard title="Today's Sales" value={formatCurrency(stats.todayTotal, settings.currency)} icon={DollarSign} color="green" />
        <StatCard title="Monthly Sales" value={formatCurrency(stats.monthTotal, settings.currency)} icon={TrendingUp} color="blue" />
        <StatCard title="Products in Stock" value={stats.inStock} subtitle={`${stats.totalProducts} total products`} icon={Package} color="purple" />
        <StatCard title="Low Stock Alerts" value={stats.lowStock} icon={AlertTriangle} color="orange" />
        <StatCard title="Out of Stock" value={stats.outOfStock} icon={Box} color="red" />
        <StatCard title="Customers" value={stats.totalCustomers} icon={Users} color="teal" />
        <StatCard title="Suppliers" value={stats.totalSuppliers} icon={Truck} color="indigo" />
        <StatCard title="Pending Orders" value={stats.pendingPOs} icon={ShoppingCart} color="yellow" />
      </div>

      <div className="dashboard-grid">
        <Card title="Revenue (Last 7 Days)" className="chart-card">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" stroke="#64748b" />
              <YAxis stroke="#64748b" tickFormatter={(v) => `$${v}`} />
              <Tooltip formatter={(v) => formatCurrency(v, settings.currency)} />
              <Area type="monotone" dataKey="revenue" stroke="#2563eb" fill="#93c5fd" fillOpacity={0.4} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Inventory by Category" className="chart-card">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={60} />
              <YAxis stroke="#64748b" tickFormatter={(v) => `$${v}`} />
              <Tooltip formatter={(v) => formatCurrency(v, settings.currency)} />
              <Bar dataKey="value" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="dashboard-grid">
        <Card title="Low Stock Alerts">
          {stats.lowStockItems.length === 0 ? (
            <p className="text-muted">All products are adequately stocked.</p>
          ) : (
            <ul className="alert-list">
              {stats.lowStockItems.map((p) => (
                <li key={p.id} className="alert-item warning">
                  <span>{p.name}</span>
                  <Badge variant="warning">{p.stock} left</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Out of Stock">
          {stats.outOfStockItems.length === 0 ? (
            <p className="text-muted">No out-of-stock items.</p>
          ) : (
            <ul className="alert-list">
              {stats.outOfStockItems.map((p) => (
                <li key={p.id} className="alert-item danger">
                  <span>{p.name}</span>
                  <Badge variant="danger">Out of stock</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Recent Sales">
        <DataTable columns={recentColumns} data={stats.recentSales} emptyMessage="No recent sales" />
      </Card>
    </div>
  );
};

export default Dashboard;
