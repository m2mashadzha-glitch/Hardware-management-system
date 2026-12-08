import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, Select, FormActions } from '../components/common/Form';
import { formatDate, generateId } from '../utils/formatters';

const Delivery = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ customerId: '', saleId: '', driver: '', address: '', scheduledDate: '', notes: '' });

  const createDelivery = () => {
    if (!form.customerId || !form.address) return;
    update((prev) => ({
      ...prev,
      deliveries: [{
        id: generateId('del'),
        orderNumber: `DEL-${Date.now().toString().slice(-6)}`,
        ...form,
        status: 'pending',
        deliveredDate: null,
        signature: false,
      }, ...prev.deliveries],
    }));
    logActivity(user.id, 'Delivery created', 'Delivery', form.address);
    setModalOpen(false);
  };

  const updateStatus = (id, status) => {
    update((prev) => ({
      ...prev,
      deliveries: prev.deliveries.map((d) =>
        d.id === id ? { ...d, status, deliveredDate: status === 'delivered' ? new Date().toISOString().split('T')[0] : d.deliveredDate, signature: status === 'delivered' } : d
      ),
    }));
  };

  const statusVariant = { pending: 'warning', in_transit: 'info', delivered: 'success', cancelled: 'danger' };

  return (
    <div>
      <PageHeader
        title="Delivery Management"
        subtitle="Manage delivery orders and tracking"
        actions={<button className="btn btn-primary" onClick={() => setModalOpen(true)}><Plus size={18} /> New Delivery</button>}
      />

      <Card>
        <DataTable columns={[
          { key: 'orderNumber', label: 'Order #' },
          { key: 'customer', label: 'Customer', render: (r) => store.customers.find((c) => c.id === r.customerId)?.name },
          { key: 'driver', label: 'Driver' },
          { key: 'address', label: 'Address' },
          { key: 'scheduledDate', label: 'Scheduled', render: (r) => formatDate(r.scheduledDate) },
          { key: 'status', label: 'Status', render: (r) => <Badge variant={statusVariant[r.status]}>{r.status}</Badge> },
          { key: 'signature', label: 'Signed', render: (r) => r.signature ? '✓' : '—' },
          { key: 'actions', label: 'Actions', render: (r) => (
            <div className="action-btns">
              {r.status === 'pending' && <button className="btn btn-sm btn-info" onClick={() => updateStatus(r.id, 'in_transit')}>Dispatch</button>}
              {r.status === 'in_transit' && <button className="btn btn-sm btn-success" onClick={() => updateStatus(r.id, 'delivered')}>Delivered</button>}
            </div>
          )},
        ]} data={store.deliveries} />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Delivery Order">
        <Select label="Customer" required value={form.customerId} onChange={(e) => {
          const customer = store.customers.find((c) => c.id === e.target.value);
          setForm({ ...form, customerId: e.target.value, address: customer?.address || '' });
        }} options={store.customers.map((c) => ({ value: c.id, label: c.name }))} placeholder="Select customer" />
        <Input label="Delivery Address" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <Input label="Driver" value={form.driver} onChange={(e) => setForm({ ...form, driver: e.target.value })} />
        <Input label="Scheduled Date" type="date" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} />
        <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={createDelivery}>Create</button>
        </FormActions>
      </Modal>
    </div>
  );
};

export default Delivery;
