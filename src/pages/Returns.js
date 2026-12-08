import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, Tabs } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, Select, FormActions } from '../components/common/Form';
import { formatCurrency, formatDate, generateId } from '../utils/formatters';

const Returns = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [tab, setTab] = useState('customer');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ type: 'customer', saleId: '', supplierId: '', customerId: '', productId: '', quantity: 1, reason: '' });

  const customerReturns = store.returns.filter((r) => r.type === 'customer');
  const supplierReturns = store.returns.filter((r) => r.type === 'supplier');

  const handleReturn = () => {
    if (!form.productId || !form.quantity) return;
    const product = store.products.find((p) => p.id === form.productId);
    const total = (product?.sellingPrice || 0) * form.quantity;

    update((prev) => ({
      ...prev,
      returns: [{
        id: generateId('ret'),
        type: form.type,
        referenceNumber: `RET-${Date.now().toString().slice(-6)}`,
        saleId: form.saleId || null,
        supplierId: form.supplierId || null,
        customerId: form.customerId || null,
        items: [{ productId: form.productId, quantity: form.quantity, reason: form.reason }],
        total,
        status: form.type === 'customer' ? 'refunded' : 'credit_note',
        date: new Date().toISOString().split('T')[0],
        processedBy: user.id,
      }, ...prev.returns],
      products: prev.products.map((p) =>
        p.id === form.productId ? { ...p, stock: p.stock + form.quantity } : p
      ),
    }));
    logActivity(user.id, `${form.type} return processed`, 'Returns', `RET - ${formatCurrency(total, store.settings.currency)}`);
    setModalOpen(false);
  };

  const returnColumns = [
    { key: 'referenceNumber', label: 'Reference' },
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'party', label: 'Party', render: (r) => {
      if (r.type === 'customer') return store.customers.find((c) => c.id === r.customerId)?.name || '—';
      return store.suppliers.find((s) => s.id === r.supplierId)?.companyName || '—';
    }},
    { key: 'total', label: 'Amount', render: (r) => formatCurrency(r.total, store.settings.currency) },
    { key: 'status', label: 'Status', render: (r) => <Badge variant={r.status === 'refunded' ? 'success' : 'info'}>{r.status}</Badge> },
  ];

  return (
    <div>
      <PageHeader
        title="Returns Management"
        subtitle="Process customer and supplier returns"
        actions={<button className="btn btn-primary" onClick={() => { setForm({ ...form, type: tab }); setModalOpen(true); }}><Plus size={18} /> New Return</button>}
      />

      <Tabs tabs={[
        { id: 'customer', label: 'Customer Returns', count: customerReturns.length },
        { id: 'supplier', label: 'Supplier Returns', count: supplierReturns.length },
      ]} active={tab} onChange={setTab} />

      <Card>
        <DataTable columns={returnColumns} data={tab === 'customer' ? customerReturns : supplierReturns} emptyMessage="No returns recorded" />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={`New ${tab === 'customer' ? 'Customer' : 'Supplier'} Return`}>
        {tab === 'customer' ? (
          <Select label="Customer" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}
            options={store.customers.map((c) => ({ value: c.id, label: c.name }))} placeholder="Select customer" />
        ) : (
          <Select label="Supplier" value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
            options={store.suppliers.map((s) => ({ value: s.id, label: s.companyName }))} placeholder="Select supplier" />
        )}
        <Select label="Product" required value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}
          options={store.products.map((p) => ({ value: p.id, label: p.name }))} placeholder="Select product" />
        <Input label="Quantity" type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })} />
        <Input label="Reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleReturn}>Process Return</button>
        </FormActions>
      </Modal>
    </div>
  );
};

export default Returns;
