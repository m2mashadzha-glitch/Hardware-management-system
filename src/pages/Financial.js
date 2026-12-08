import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, Tabs } from '../components/common/Table';
import { Card, StatCard } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, Select, FormActions } from '../components/common/Form';
import { formatCurrency, formatDate, generateId } from '../utils/formatters';

const Financial = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ type: 'expense', category: '', description: '', amount: 0 });

  const totalIncome = store.income.reduce((s, i) => s + i.amount, 0) + store.sales.reduce((s, sale) => s + sale.total, 0);
  const totalExpenses = store.expenses.reduce((s, e) => s + e.amount, 0);
  const profit = totalIncome - totalExpenses;
  const receivable = store.customers.reduce((s, c) => s + c.balance, 0);
  const payable = store.suppliers.reduce((s, sup) => s + sup.balance, 0);

  const handleSave = () => {
    if (!form.amount || !form.description) return;
    const entry = { id: generateId(form.type === 'expense' ? 'exp' : 'inc'), category: form.category, description: form.description, amount: form.amount, date: new Date().toISOString().split('T')[0], branchId: 'br_main', recordedBy: user.id };
    update((prev) => ({
      ...prev,
      [form.type === 'expense' ? 'expenses' : 'income']: [entry, ...prev[form.type === 'expense' ? 'expenses' : 'income']],
    }));
    logActivity(user.id, `${form.type} recorded`, 'Financial', formatCurrency(form.amount, store.settings.currency));
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Financial Management"
        subtitle="Income, expenses, profit & loss, and cashbook"
        actions={<button className="btn btn-primary" onClick={() => setModalOpen(true)}><Plus size={18} /> Add Entry</button>}
      />

      <div className="stats-grid">
        <StatCard title="Total Revenue" value={formatCurrency(totalIncome, store.settings.currency)} color="green" />
        <StatCard title="Total Expenses" value={formatCurrency(totalExpenses, store.settings.currency)} color="red" />
        <StatCard title="Net Profit" value={formatCurrency(profit, store.settings.currency)} color={profit >= 0 ? 'blue' : 'red'} />
        <StatCard title="Accounts Receivable" value={formatCurrency(receivable, store.settings.currency)} color="orange" />
        <StatCard title="Accounts Payable" value={formatCurrency(payable, store.settings.currency)} color="yellow" />
      </div>

      <Tabs tabs={[
        { id: 'overview', label: 'P&L Overview' },
        { id: 'income', label: 'Income', count: store.income.length },
        { id: 'expenses', label: 'Expenses', count: store.expenses.length },
        { id: 'cashbook', label: 'Cashbook' },
        { id: 'cashup', label: 'Daily Cash-up', count: store.cashUps.length },
      ]} active={tab} onChange={setTab} />

      {tab === 'overview' && (
        <Card title="Profit & Loss Statement">
          <div className="pl-statement">
            <div className="pl-row"><span>Total Sales Revenue</span><span>{formatCurrency(store.sales.reduce((s, sale) => s + sale.total, 0), store.settings.currency)}</span></div>
            <div className="pl-row"><span>Other Income</span><span>{formatCurrency(store.income.reduce((s, i) => s + i.amount, 0), store.settings.currency)}</span></div>
            <div className="pl-row subtotal"><span>Total Income</span><span>{formatCurrency(totalIncome, store.settings.currency)}</span></div>
            <div className="pl-row expense"><span>Total Expenses</span><span>-{formatCurrency(totalExpenses, store.settings.currency)}</span></div>
            <div className="pl-row total"><span>Net Profit / Loss</span><span>{formatCurrency(profit, store.settings.currency)}</span></div>
            <div className="pl-row"><span>Tax Collected (est.)</span><span>{formatCurrency(store.sales.reduce((s, sale) => s + sale.tax, 0), store.settings.currency)}</span></div>
          </div>
        </Card>
      )}

      {tab === 'income' && (
        <Card><DataTable columns={[
          { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
          { key: 'category', label: 'Category' },
          { key: 'description', label: 'Description' },
          { key: 'amount', label: 'Amount', render: (r) => formatCurrency(r.amount, store.settings.currency) },
        ]} data={store.income} /></Card>
      )}

      {tab === 'expenses' && (
        <Card><DataTable columns={[
          { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
          { key: 'category', label: 'Category' },
          { key: 'description', label: 'Description' },
          { key: 'amount', label: 'Amount', render: (r) => formatCurrency(r.amount, store.settings.currency) },
        ]} data={store.expenses} /></Card>
      )}

      {tab === 'cashbook' && (
        <Card title="Cashbook">
          <DataTable columns={[
            { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
            { key: 'type', label: 'Type' },
            { key: 'description', label: 'Description' },
            { key: 'amount', label: 'Amount', render: (r) => <span className={r.type === 'Income' ? 'text-success' : 'text-danger'}>{r.type === 'Income' ? '+' : '-'}{formatCurrency(r.amount, store.settings.currency)}</span> },
          ]} data={[
            ...store.income.map((i) => ({ ...i, type: 'Income' })),
            ...store.expenses.map((e) => ({ ...e, type: 'Expense' })),
          ].sort((a, b) => b.date.localeCompare(a.date))} />
        </Card>
      )}

      {tab === 'cashup' && (
        <Card><DataTable columns={[
          { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
          { key: 'openingFloat', label: 'Opening', render: (r) => formatCurrency(r.openingFloat, store.settings.currency) },
          { key: 'cashSales', label: 'Cash', render: (r) => formatCurrency(r.cashSales, store.settings.currency) },
          { key: 'cardSales', label: 'Card', render: (r) => formatCurrency(r.cardSales, store.settings.currency) },
          { key: 'closingCash', label: 'Closing', render: (r) => formatCurrency(r.closingCash, store.settings.currency) },
          { key: 'variance', label: 'Variance', render: (r) => <span className={r.variance !== 0 ? 'text-danger' : 'text-success'}>{formatCurrency(r.variance, store.settings.currency)}</span> },
        ]} data={store.cashUps} /></Card>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Financial Entry">
        <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} options={[{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }]} />
        <Input label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
        <Input label="Description" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <Input label="Amount" type="number" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save</button>
        </FormActions>
      </Modal>
    </div>
  );
};

export default Financial;
