import React, { useState } from 'react';
import { Plus, Edit2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, SearchBar } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, FormRow, FormActions } from '../components/common/Form';
import { formatCurrency, generateId } from '../utils/formatters';

const emptyCustomer = {
  customerId: '', name: '', phone: '', email: '', address: '',
  loyaltyPoints: 0, creditLimit: 0, balance: 0, isActive: true,
};

const Customers = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyCustomer);
  const [viewId, setViewId] = useState(null);

  const filtered = store.customers.filter((c) =>
    !search || [c.name, c.customerId, c.phone, c.email].some((f) =>
      f && f.toLowerCase().includes(search.toLowerCase())
    )
  );

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyCustomer, customerId: `CUST-${String(store.customers.length + 1).padStart(4, '0')}` });
    setModalOpen(true);
  };

  const openEdit = (c) => { setEditing(c.id); setForm(c); setModalOpen(true); };

  const handleSave = () => {
    if (!form.name) return;
    update((prev) => ({
      ...prev,
      customers: editing
        ? prev.customers.map((c) => (c.id === editing ? { ...c, ...form } : c))
        : [...prev.customers, { ...form, id: generateId('cus') }],
    }));
    logActivity(user.id, editing ? 'Customer updated' : 'Customer added', 'Customers', form.name);
    setModalOpen(false);
  };

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const viewCustomer = viewId ? store.customers.find((c) => c.id === viewId) : null;
  const purchaseHistory = viewId ? store.sales.filter((s) => s.customerId === viewId) : [];

  const columns = [
    { key: 'customerId', label: 'ID' },
    { key: 'name', label: 'Name' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'loyaltyPoints', label: 'Points', render: (r) => <Badge variant="info">{r.loyaltyPoints} pts</Badge> },
    { key: 'balance', label: 'Balance', render: (r) => <Badge variant={r.balance > 0 ? 'warning' : 'success'}>{formatCurrency(r.balance, store.settings.currency)}</Badge> },
    { key: 'creditLimit', label: 'Credit Limit', render: (r) => formatCurrency(r.creditLimit, store.settings.currency) },
    { key: 'actions', label: 'Actions', render: (r) => (
      <div className="action-btns">
        <button className="btn btn-sm btn-secondary" onClick={() => setViewId(r.id)}>History</button>
        <button className="btn-icon" onClick={() => openEdit(r)}><Edit2 size={16} /></button>
      </div>
    )},
  ];

  return (
    <div>
      <PageHeader
        title="Customer Management"
        subtitle="Manage customers, loyalty, and credit accounts"
        actions={<button className="btn btn-primary" onClick={openAdd}><Plus size={18} /> Add Customer</button>}
      />

      <Card>
        <SearchBar value={search} onChange={setSearch} placeholder="Search customers..." />
        <DataTable columns={columns} data={filtered} />
      </Card>

      {viewCustomer && (
        <Modal isOpen={!!viewId} onClose={() => setViewId(null)} title={`${viewCustomer.name} - Statement`} size="lg">
          <div className="detail-grid">
            <div><strong>Customer ID:</strong> {viewCustomer.customerId}</div>
            <div><strong>Loyalty Points:</strong> {viewCustomer.loyaltyPoints}</div>
            <div><strong>Credit Limit:</strong> {formatCurrency(viewCustomer.creditLimit, store.settings.currency)}</div>
            <div><strong>Outstanding Balance:</strong> {formatCurrency(viewCustomer.balance, store.settings.currency)}</div>
          </div>
          <h4>Purchase History</h4>
          <DataTable
            columns={[
              { key: 'invoiceNumber', label: 'Invoice' },
              { key: 'saleDate', label: 'Date' },
              { key: 'total', label: 'Amount', render: (r) => formatCurrency(r.total, store.settings.currency) },
              { key: 'paymentMethod', label: 'Payment' },
            ]}
            data={purchaseHistory}
            emptyMessage="No purchase history"
          />
        </Modal>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Customer' : 'Add Customer'}>
        <FormRow>
          <Input label="Customer ID" value={form.customerId} onChange={(e) => set('customerId', e.target.value)} />
          <Input label="Name" required value={form.name} onChange={(e) => set('name', e.target.value)} />
        </FormRow>
        <FormRow>
          <Input label="Phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          <Input label="Email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
        </FormRow>
        <Input label="Address" value={form.address} onChange={(e) => set('address', e.target.value)} />
        <FormRow>
          <Input label="Credit Limit" type="number" value={form.creditLimit} onChange={(e) => set('creditLimit', parseFloat(e.target.value) || 0)} />
          <Input label="Loyalty Points" type="number" value={form.loyaltyPoints} onChange={(e) => set('loyaltyPoints', parseInt(e.target.value) || 0)} />
        </FormRow>
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save</button>
        </FormActions>
      </Modal>
    </div>
  );
};

export default Customers;
