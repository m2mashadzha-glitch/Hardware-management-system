import React, { useState } from 'react';
import { Plus, Edit2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, SearchBar } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, FormRow, FormActions } from '../components/common/Form';
import { formatCurrency, generateId } from '../utils/formatters';

const emptySupplier = {
  companyName: '', contactPerson: '', phone: '', email: '', address: '',
  taxNumber: '', paymentTerms: 'Net 30', balance: 0, isActive: true,
};

const Suppliers = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptySupplier);
  const [viewId, setViewId] = useState(null);

  const filtered = store.suppliers.filter((s) =>
    !search || [s.companyName, s.contactPerson, s.phone].some((f) =>
      f.toLowerCase().includes(search.toLowerCase())
    )
  );

  const openAdd = () => { setEditing(null); setForm(emptySupplier); setModalOpen(true); };
  const openEdit = (s) => { setEditing(s.id); setForm(s); setModalOpen(true); };

  const handleSave = () => {
    if (!form.companyName) return;
    update((prev) => ({
      ...prev,
      suppliers: editing
        ? prev.suppliers.map((s) => (s.id === editing ? { ...s, ...form } : s))
        : [...prev.suppliers, { ...form, id: generateId('sup') }],
    }));
    logActivity(user.id, editing ? 'Supplier updated' : 'Supplier added', 'Suppliers', form.companyName);
    setModalOpen(false);
  };

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const viewSupplier = viewId ? store.suppliers.find((s) => s.id === viewId) : null;
  const purchaseHistory = viewId
    ? store.purchaseOrders.filter((po) => po.supplierId === viewId)
    : [];

  const columns = [
    { key: 'companyName', label: 'Company' },
    { key: 'contactPerson', label: 'Contact' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'paymentTerms', label: 'Terms' },
    { key: 'balance', label: 'Outstanding', render: (r) => (
      <Badge variant={r.balance > 0 ? 'warning' : 'success'}>{formatCurrency(r.balance, store.settings.currency)}</Badge>
    )},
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
        title="Supplier Management"
        subtitle="Manage supplier information and purchase history"
        actions={<button className="btn btn-primary" onClick={openAdd}><Plus size={18} /> Add Supplier</button>}
      />

      <Card>
        <SearchBar value={search} onChange={setSearch} placeholder="Search suppliers..." />
        <DataTable columns={columns} data={filtered} />
      </Card>

      {viewSupplier && (
        <Modal isOpen={!!viewId} onClose={() => setViewId(null)} title={`${viewSupplier.companyName} - Purchase History`} size="lg">
          <div className="detail-grid">
            <div><strong>Contact:</strong> {viewSupplier.contactPerson}</div>
            <div><strong>Phone:</strong> {viewSupplier.phone}</div>
            <div><strong>Email:</strong> {viewSupplier.email}</div>
            <div><strong>Outstanding:</strong> {formatCurrency(viewSupplier.balance, store.settings.currency)}</div>
          </div>
          <DataTable
            columns={[
              { key: 'orderNumber', label: 'PO #' },
              { key: 'orderDate', label: 'Date' },
              { key: 'total', label: 'Total', render: (r) => formatCurrency(r.total, store.settings.currency) },
              { key: 'status', label: 'Status', render: (r) => <Badge variant={r.status === 'received' ? 'success' : 'warning'}>{r.status}</Badge> },
            ]}
            data={purchaseHistory}
            emptyMessage="No purchase history"
          />
        </Modal>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Supplier' : 'Add Supplier'}>
        <Input label="Company Name" required value={form.companyName} onChange={(e) => set('companyName', e.target.value)} />
        <FormRow>
          <Input label="Contact Person" value={form.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} />
          <Input label="Phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
        </FormRow>
        <FormRow>
          <Input label="Email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
          <Input label="Tax Number" value={form.taxNumber} onChange={(e) => set('taxNumber', e.target.value)} />
        </FormRow>
        <Input label="Address" value={form.address} onChange={(e) => set('address', e.target.value)} />
        <Input label="Payment Terms" value={form.paymentTerms} onChange={(e) => set('paymentTerms', e.target.value)} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save</button>
        </FormActions>
      </Modal>
    </div>
  );
};

export default Suppliers;
