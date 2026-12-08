import React, { useState } from 'react';
import { Plus, Edit2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable } from '../components/common/Table';
import { Card, StatCard } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, FormActions } from '../components/common/Form';
import { formatCurrency, generateId } from '../utils/formatters';

const Branches = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', address: '', phone: '', manager: '', isActive: true });

  const getBranchStats = (branchId) => {
    const products = store.products.filter((p) => p.branchId === branchId);
    const sales = store.sales.filter((s) => s.branchId === branchId);
    return {
      stock: products.reduce((s, p) => s + p.stock, 0),
      value: products.reduce((s, p) => s + p.stock * p.costPrice, 0),
      salesTotal: sales.reduce((s, sale) => s + sale.total, 0),
    };
  };

  const handleSave = () => {
    if (!form.name) return;
    update((prev) => ({
      ...prev,
      branches: editing
        ? prev.branches.map((b) => (b.id === editing ? { ...b, ...form } : b))
        : [...prev.branches, { ...form, id: generateId('br') }],
    }));
    logActivity(user.id, editing ? 'Branch updated' : 'Branch added', 'Branches', form.name);
    setModalOpen(false);
  };

  const columns = [
    { key: 'name', label: 'Branch' },
    { key: 'address', label: 'Address' },
    { key: 'phone', label: 'Phone' },
    { key: 'manager', label: 'Manager' },
    { key: 'stock', label: 'Stock Units', render: (r) => getBranchStats(r.id).stock },
    { key: 'sales', label: 'Total Sales', render: (r) => formatCurrency(getBranchStats(r.id).salesTotal, store.settings.currency) },
    { key: 'actions', label: '', render: (r) => (
      <button className="btn-icon" onClick={() => { setEditing(r.id); setForm(r); setModalOpen(true); }}><Edit2 size={16} /></button>
    )},
  ];

  return (
    <div>
      <PageHeader
        title="Branch Management"
        subtitle="Manage multiple store locations"
        actions={<button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ name: '', address: '', phone: '', manager: '', isActive: true }); setModalOpen(true); }}><Plus size={18} /> Add Branch</button>}
      />

      <div className="stats-grid">
        {store.branches.map((b) => {
          const stats = getBranchStats(b.id);
          return (
            <StatCard key={b.id} title={b.name} value={formatCurrency(stats.salesTotal, store.settings.currency)} subtitle={`${stats.stock} units | ${formatCurrency(stats.value, store.settings.currency)} stock value`} color="blue" />
          );
        })}
      </div>

      <Card title="All Branches">
        <DataTable columns={columns} data={store.branches} />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Branch' : 'Add Branch'}>
        <Input label="Branch Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <Input label="Manager" value={form.manager} onChange={(e) => setForm({ ...form, manager: e.target.value })} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save</button>
        </FormActions>
      </Modal>
    </div>
  );
};

export default Branches;
