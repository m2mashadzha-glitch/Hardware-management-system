import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, Tabs } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, Select, FormActions } from '../components/common/Form';
import { formatCurrency, formatDate, generateId } from '../utils/formatters';

const Credit = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [tab, setTab] = useState('accounts');
  const [paymentModal, setPaymentModal] = useState(false);
  const [form, setForm] = useState({ customerId: '', amount: 0, method: 'Cash', reference: '' });

  const creditCustomers = store.customers.filter((c) => c.creditLimit > 0 || c.balance > 0);

  const recordPayment = () => {
    if (!form.customerId || !form.amount) return;
    update((prev) => ({
      ...prev,
      creditPayments: [{ id: generateId('cp'), ...form, date: new Date().toISOString().split('T')[0] }, ...prev.creditPayments],
      customers: prev.customers.map((c) =>
        c.id === form.customerId ? { ...c, balance: Math.max(0, c.balance - form.amount) } : c
      ),
    }));
    logActivity(user.id, 'Credit payment received', 'Credit', formatCurrency(form.amount, store.settings.currency));
    setPaymentModal(false);
  };

  return (
    <div>
      <PageHeader
        title="Credit Sales"
        subtitle="Manage customer credit accounts and payments"
        actions={<button className="btn btn-primary" onClick={() => setPaymentModal(true)}><Plus size={18} /> Record Payment</button>}
      />

      <Tabs tabs={[
        { id: 'accounts', label: 'Credit Accounts', count: creditCustomers.length },
        { id: 'payments', label: 'Payment History', count: store.creditPayments.length },
        { id: 'outstanding', label: 'Outstanding' },
      ]} active={tab} onChange={setTab} />

      {tab === 'accounts' && (
        <Card>
          <DataTable columns={[
            { key: 'customerId', label: 'ID' },
            { key: 'name', label: 'Customer' },
            { key: 'creditLimit', label: 'Credit Limit', render: (r) => formatCurrency(r.creditLimit, store.settings.currency) },
            { key: 'balance', label: 'Outstanding', render: (r) => <Badge variant={r.balance > 0 ? 'warning' : 'success'}>{formatCurrency(r.balance, store.settings.currency)}</Badge> },
            { key: 'available', label: 'Available Credit', render: (r) => formatCurrency(Math.max(0, r.creditLimit - r.balance), store.settings.currency) },
            { key: 'loyaltyPoints', label: 'Loyalty Points' },
          ]} data={creditCustomers} />
        </Card>
      )}

      {tab === 'payments' && (
        <Card>
          <DataTable columns={[
            { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
            { key: 'customer', label: 'Customer', render: (r) => store.customers.find((c) => c.id === r.customerId)?.name },
            { key: 'amount', label: 'Amount', render: (r) => formatCurrency(r.amount, store.settings.currency) },
            { key: 'method', label: 'Method' },
            { key: 'reference', label: 'Reference' },
          ]} data={store.creditPayments} emptyMessage="No credit payments recorded" />
        </Card>
      )}

      {tab === 'outstanding' && (
        <Card title="Outstanding Balances">
          <DataTable columns={[
            { key: 'name', label: 'Customer' },
            { key: 'balance', label: 'Amount Due', render: (r) => formatCurrency(r.balance, store.settings.currency) },
            { key: 'creditLimit', label: 'Credit Limit', render: (r) => formatCurrency(r.creditLimit, store.settings.currency) },
            { key: 'overdue', label: 'Status', render: (r) => <Badge variant={r.balance > r.creditLimit * 0.8 ? 'danger' : 'warning'}>{r.balance > r.creditLimit * 0.8 ? 'Near Limit' : 'Active'}</Badge> },
          ]} data={creditCustomers.filter((c) => c.balance > 0)} />
        </Card>
      )}

      <Modal isOpen={paymentModal} onClose={() => setPaymentModal(false)} title="Record Credit Payment">
        <Select label="Customer" required value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}
          options={creditCustomers.map((c) => ({ value: c.id, label: `${c.name} (Bal: ${formatCurrency(c.balance, store.settings.currency)})` }))} placeholder="Select customer" />
        <Input label="Amount" type="number" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} />
        <Select label="Method" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} options={['Cash', 'Card', 'EFT', 'Mobile Money']} />
        <Input label="Reference" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setPaymentModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={recordPayment}>Record Payment</button>
        </FormActions>
      </Modal>
    </div>
  );
};

export default Credit;
