import React, { useState, useMemo } from 'react';
import { Download } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useStore } from '../context/StoreContext';
import { PageHeader, Tabs } from '../components/common/Table';
import { Card } from '../components/common/Card';
import { DataTable } from '../components/common/Table';
import { formatCurrency } from '../utils/formatters';
import { exportToCSV } from '../utils/export';

const COLORS = ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];

const Reports = () => {
  const { store } = useStore();
  const [tab, setTab] = useState('sales');
  const { settings, sales, products, customers, suppliers, expenses } = store;

  const salesByMonth = useMemo(() => {
    const months = {};
    sales.forEach((s) => {
      const month = s.saleDate.slice(0, 7);
      months[month] = (months[month] || 0) + s.total;
    });
    return Object.entries(months).map(([month, total]) => ({ month, total }));
  }, [sales]);

  const topProducts = useMemo(() => {
    const counts = {};
    sales.forEach((s) => s.items.forEach((i) => {
      counts[i.productId] = (counts[i.productId] || 0) + i.quantity;
    }));
    return Object.entries(counts)
      .map(([id, qty]) => ({ name: products.find((p) => p.id === id)?.name || id, quantity: qty }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10);
  }, [sales, products]);

  const stockValuation = products.reduce((s, p) => s + p.stock * p.costPrice, 0);
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= p.reorderLevel);
  const deadStock = products.filter((p) => p.stock > 0 && !sales.some((s) => s.items.some((i) => i.productId === p.id)));
  const topCustomers = [...customers]
    .map((c) => ({ ...c, totalSpent: sales.filter((s) => s.customerId === c.id).reduce((sum, s) => sum + s.total, 0) }))
    .sort((a, b) => b.totalSpent - a.totalSpent);

  const handleExport = (data, name) => exportToCSV(data, name);

  return (
    <div>
      <PageHeader title="Reports" subtitle="Comprehensive business analytics and reports" />

      <Tabs tabs={[
        { id: 'sales', label: 'Sales' },
        { id: 'inventory', label: 'Inventory' },
        { id: 'suppliers', label: 'Suppliers' },
        { id: 'customers', label: 'Customers' },
        { id: 'financial', label: 'Financial' },
      ]} active={tab} onChange={setTab} />

      {tab === 'sales' && (
        <>
          <Card title="Monthly Sales" actions={<button className="btn btn-sm btn-secondary" onClick={() => handleExport(salesByMonth, 'monthly-sales')}><Download size={14} /> Export</button>}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={salesByMonth}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v) => `$${v}`} />
                <Tooltip formatter={(v) => formatCurrency(v, settings.currency)} />
                <Bar dataKey="total" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
          <Card title="Fast-Moving Products">
            <DataTable columns={[
              { key: 'name', label: 'Product' },
              { key: 'quantity', label: 'Units Sold' },
            ]} data={topProducts} />
          </Card>
        </>
      )}

      {tab === 'inventory' && (
        <>
          <div className="stats-grid">
            <Card><h4>Stock Valuation</h4><p className="report-big">{formatCurrency(stockValuation, settings.currency)}</p></Card>
            <Card><h4>Low Stock Items</h4><p className="report-big">{lowStock.length}</p></Card>
            <Card><h4>Dead Stock Items</h4><p className="report-big">{deadStock.length}</p></Card>
          </div>
          <Card title="Low Stock Report" actions={<button className="btn btn-sm btn-secondary" onClick={() => handleExport(lowStock, 'low-stock')}><Download size={14} /> Export</button>}>
            <DataTable columns={[
              { key: 'name', label: 'Product' },
              { key: 'stock', label: 'Current Stock' },
              { key: 'reorderLevel', label: 'Reorder Level' },
              { key: 'value', label: 'Value', render: (r) => formatCurrency(r.stock * r.costPrice, settings.currency) },
            ]} data={lowStock} />
          </Card>
        </>
      )}

      {tab === 'suppliers' && (
        <Card title="Supplier Outstanding Balances" actions={<button className="btn btn-sm btn-secondary" onClick={() => handleExport(suppliers, 'supplier-balances')}><Download size={14} /> Export</button>}>
          <DataTable columns={[
            { key: 'companyName', label: 'Supplier' },
            { key: 'paymentTerms', label: 'Terms' },
            { key: 'balance', label: 'Outstanding', render: (r) => formatCurrency(r.balance, settings.currency) },
            { key: 'purchases', label: 'Total POs', render: (r) => store.purchaseOrders.filter((po) => po.supplierId === r.id).length },
          ]} data={suppliers} />
        </Card>
      )}

      {tab === 'customers' && (
        <Card title="Top Customers" actions={<button className="btn btn-sm btn-secondary" onClick={() => handleExport(topCustomers, 'top-customers')}><Download size={14} /> Export</button>}>
          <DataTable columns={[
            { key: 'name', label: 'Customer' },
            { key: 'totalSpent', label: 'Total Spent', render: (r) => formatCurrency(r.totalSpent, settings.currency) },
            { key: 'loyaltyPoints', label: 'Loyalty Points' },
            { key: 'balance', label: 'Balance', render: (r) => formatCurrency(r.balance, settings.currency) },
          ]} data={topCustomers} />
        </Card>
      )}

      {tab === 'financial' && (
        <>
          <Card title="Revenue vs Expenses">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={[
                  { name: 'Revenue', value: sales.reduce((s, sale) => s + sale.total, 0) },
                  { name: 'Expenses', value: expenses.reduce((s, e) => s + e.amount, 0) },
                ]} cx="50%" cy="50%" outerRadius={100} dataKey="value" label>
                  {[0, 1].map((i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v, settings.currency)} />
              </PieChart>
            </ResponsiveContainer>
          </Card>
          <Card title="Tax Summary">
            <DataTable columns={[
              { key: 'period', label: 'Period' },
              { key: 'tax', label: 'Tax Collected', render: (r) => formatCurrency(r.tax, settings.currency) },
            ]} data={[{ period: 'Current Month', tax: sales.reduce((s, sale) => s + sale.tax, 0) }]} />
          </Card>
        </>
      )}
    </div>
  );
};

export default Reports;
