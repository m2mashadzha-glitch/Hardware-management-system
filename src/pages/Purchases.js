import React, { useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, Tabs } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, Select, FormActions } from '../components/common/Form';
import { formatCurrency, formatDate, generateId } from '../utils/formatters';

const Purchases = () => {
  const { store, update, logActivity, addNotification } = useStore();
  const { user } = useAuth();
  const [tab, setTab] = useState('orders');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ supplierId: '', productId: '', quantity: 1, unitCost: 0, notes: '' });
  const [paymentModal, setPaymentModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ supplierId: '', amount: 0, method: 'EFT', reference: '' });

  const createPO = () => {
    if (!form.supplierId || !form.productId || !form.quantity) return;
    const subtotal = form.quantity * form.unitCost;
    const tax = subtotal * (store.settings.taxRate / 100);
    const po = {
      id: generateId('po'),
      orderNumber: `PO-${Date.now().toString().slice(-6)}`,
      supplierId: form.supplierId,
      branchId: 'br_main',
      items: [{ productId: form.productId, quantity: form.quantity, unitCost: form.unitCost, received: 0 }],
      subtotal, tax, total: subtotal + tax,
      status: 'pending',
      orderDate: new Date().toISOString().split('T')[0],
      expectedDate: new Date().toISOString().split('T')[0],
      receivedDate: null,
      createdBy: user.id,
      notes: form.notes,
    };
    update((prev) => ({ ...prev, purchaseOrders: [po, ...prev.purchaseOrders] }));
    addNotification({ type: 'purchase', title: 'New Purchase Order', message: `${po.orderNumber} created - ${formatCurrency(po.total, store.settings.currency)}` });
    logActivity(user.id, 'PO created', 'Purchases', po.orderNumber);
    setModalOpen(false);
  };

  const receiveStock = (poId) => {
    const po = store.purchaseOrders.find((p) => p.id === poId);
    if (!po) return;
    update((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((p) =>
        p.id === poId ? { ...p, status: 'received', receivedDate: new Date().toISOString().split('T')[0], items: p.items.map((i) => ({ ...i, received: i.quantity })) } : p
      ),
      products: prev.products.map((prod) => {
        const item = po.items.find((i) => i.productId === prod.id);
        return item ? { ...prod, stock: prod.stock + item.quantity } : prod;
      }),
      suppliers: prev.suppliers.map((s) =>
        s.id === po.supplierId ? { ...s, balance: s.balance + po.total } : s
      ),
      stockMovements: [
        ...po.items.map((item) => ({
          id: generateId('sm'), productId: item.productId, type: 'purchase', quantity: item.quantity,
          reference: po.orderNumber, branchId: po.branchId, date: new Date().toISOString().split('T')[0],
          notes: 'Stock received', userId: user.id,
        })),
        ...prev.stockMovements,
      ],
    }));
    logActivity(user.id, 'Stock received', 'Purchases', po.orderNumber);
  };

  const cancelPO = (poId) => {
    update((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((p) => p.id === poId ? { ...p, status: 'cancelled' } : p),
    }));
    logActivity(user.id, 'PO cancelled', 'Purchases', poId);
  };

  const approvePO = (poId) => {
    update((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((p) => p.id === poId ? { ...p, status: 'approved' } : p),
    }));
    logActivity(user.id, 'PO approved', 'Purchases', poId);
  };

  const recordPayment = () => {
    if (!paymentForm.supplierId || !paymentForm.amount) return;
    update((prev) => ({
      ...prev,
      supplierPayments: [{ id: generateId('sp'), ...paymentForm, date: new Date().toISOString().split('T')[0], notes: '' }, ...prev.supplierPayments],
      suppliers: prev.suppliers.map((s) =>
        s.id === paymentForm.supplierId ? { ...s, balance: Math.max(0, s.balance - paymentForm.amount) } : s
      ),
    }));
    logActivity(user.id, 'Supplier payment', 'Purchases', formatCurrency(paymentForm.amount, store.settings.currency));
    setPaymentModal(false);
  };

  const poColumns = [
    { key: 'orderNumber', label: 'PO #' },
    { key: 'supplier', label: 'Supplier', render: (r) => store.suppliers.find((s) => s.id === r.supplierId)?.companyName },
    { key: 'orderDate', label: 'Date', render: (r) => formatDate(r.orderDate) },
    { key: 'total', label: 'Total', render: (r) => formatCurrency(r.total, store.settings.currency) },
    { key: 'status', label: 'Status', render: (r) => <Badge variant={r.status === 'received' ? 'success' : r.status === 'cancelled' ? 'danger' : 'warning'}>{r.status}</Badge> },
    { key: 'actions', label: 'Actions', render: (r) => (
      <div className="action-btns">
        {r.status === 'pending' && <>
          <button className="btn btn-sm btn-success" onClick={() => approvePO(r.id)} title="Approve"><Check size={14} /></button>
          <button className="btn btn-sm btn-primary" onClick={() => receiveStock(r.id)} title="Receive">Receive</button>
          <button className="btn btn-sm btn-danger" onClick={() => cancelPO(r.id)} title="Cancel"><X size={14} /></button>
        </>}
        {r.status === 'approved' && <button className="btn btn-sm btn-primary" onClick={() => receiveStock(r.id)}>Receive</button>}
      </div>
    )},
  ];

  return (
    <div>
      <PageHeader
        title="Purchase Management"
        subtitle="Create and manage purchase orders"
        actions={
          <>
            <button className="btn btn-secondary" onClick={() => setPaymentModal(true)}>Supplier Payment</button>
            <button className="btn btn-primary" onClick={() => setModalOpen(true)}><Plus size={18} /> Create PO</button>
          </>
        }
      />

      <Tabs tabs={[
        { id: 'orders', label: 'Purchase Orders', count: store.purchaseOrders.length },
        { id: 'payments', label: 'Payments', count: store.supplierPayments.length },
      ]} active={tab} onChange={setTab} />

      {tab === 'orders' && <Card><DataTable columns={poColumns} data={store.purchaseOrders} /></Card>}
      {tab === 'payments' && (
        <Card>
          <DataTable
            columns={[
              { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
              { key: 'supplier', label: 'Supplier', render: (r) => store.suppliers.find((s) => s.id === r.supplierId)?.companyName },
              { key: 'amount', label: 'Amount', render: (r) => formatCurrency(r.amount, store.settings.currency) },
              { key: 'method', label: 'Method' },
              { key: 'reference', label: 'Reference' },
            ]}
            data={store.supplierPayments}
          />
        </Card>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Purchase Order">
        <Select label="Supplier" required value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
          options={store.suppliers.map((s) => ({ value: s.id, label: s.companyName }))} placeholder="Select supplier" />
        <Select label="Product" required value={form.productId} onChange={(e) => {
          const prod = store.products.find((p) => p.id === e.target.value);
          setForm({ ...form, productId: e.target.value, unitCost: prod?.costPrice || 0 });
        }} options={store.products.map((p) => ({ value: p.id, label: p.name }))} placeholder="Select product" />
        <Input label="Quantity" type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })} />
        <Input label="Unit Cost" type="number" step="0.01" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: parseFloat(e.target.value) || 0 })} />
        {form.quantity > 0 && form.unitCost > 0 && (
          <p className="text-muted">Total: {formatCurrency(form.quantity * form.unitCost * (1 + store.settings.taxRate / 100), store.settings.currency)} (incl. tax)</p>
        )}
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={createPO}>Create Order</button>
        </FormActions>
      </Modal>

      <Modal isOpen={paymentModal} onClose={() => setPaymentModal(false)} title="Record Supplier Payment">
        <Select label="Supplier" required value={paymentForm.supplierId} onChange={(e) => setPaymentForm({ ...paymentForm, supplierId: e.target.value })}
          options={store.suppliers.map((s) => ({ value: s.id, label: `${s.companyName} (Bal: ${formatCurrency(s.balance, store.settings.currency)})` }))} placeholder="Select supplier" />
        <Input label="Amount" type="number" step="0.01" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: parseFloat(e.target.value) || 0 })} />
        <Select label="Method" value={paymentForm.method} onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
          options={['Cash', 'Card', 'EFT', 'Mobile Money']} />
        <Input label="Reference" value={paymentForm.reference} onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setPaymentModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={recordPayment}>Record Payment</button>
        </FormActions>
      </Modal>
    </div>
  );
};

export default Purchases;
