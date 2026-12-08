import React, { useState } from 'react';
import { Plus, ArrowRightLeft } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, Tabs } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, Select, Textarea, FormRow, FormActions } from '../components/common/Form';
import { formatCurrency, formatDate, generateId } from '../utils/formatters';

const Inventory = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [tab, setTab] = useState('stock');
  const [adjModal, setAdjModal] = useState(false);
  const [transferModal, setTransferModal] = useState(false);
  const [adjForm, setAdjForm] = useState({ productId: '', type: 'adjustment', quantity: 0, reason: '' });
  const [transferForm, setTransferForm] = useState({ productId: '', fromBranch: 'br_main', toBranch: '', quantity: 0, notes: '' });

  const stockValue = store.products.reduce((sum, p) => sum + p.stock * p.costPrice, 0);

  const handleAdjustment = () => {
    if (!adjForm.productId || !adjForm.quantity) return;
    const qty = adjForm.type === 'damaged' || adjForm.type === 'returned'
      ? -Math.abs(adjForm.quantity)
      : adjForm.quantity;

    update((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === adjForm.productId ? { ...p, stock: Math.max(0, p.stock + qty) } : p
      ),
      stockAdjustments: [
        { id: generateId('adj'), ...adjForm, quantity: qty, branchId: 'br_main', date: new Date().toISOString().split('T')[0], userId: user.id },
        ...prev.stockAdjustments,
      ],
      stockMovements: [
        { id: generateId('sm'), productId: adjForm.productId, type: adjForm.type, quantity: qty, reference: 'ADJ', branchId: 'br_main', date: new Date().toISOString().split('T')[0], notes: adjForm.reason, userId: user.id },
        ...prev.stockMovements,
      ],
    }));
    logActivity(user.id, 'Stock adjusted', 'Inventory', `${adjForm.type}: ${adjForm.quantity}`);
    setAdjModal(false);
    setAdjForm({ productId: '', type: 'adjustment', quantity: 0, reason: '' });
  };

  const handleTransfer = () => {
    if (!transferForm.productId || !transferForm.toBranch || !transferForm.quantity) return;
    update((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === transferForm.productId
          ? { ...p, stock: Math.max(0, p.stock - transferForm.quantity) }
          : p
      ),
      stockTransfers: [
        { id: generateId('st'), ...transferForm, date: new Date().toISOString().split('T')[0], userId: user.id, status: 'completed' },
        ...prev.stockTransfers,
      ],
      stockMovements: [
        { id: generateId('sm'), productId: transferForm.productId, type: 'transfer', quantity: -transferForm.quantity, reference: 'TRF', branchId: transferForm.fromBranch, date: new Date().toISOString().split('T')[0], notes: `Transfer to ${transferForm.toBranch}`, userId: user.id },
        ...prev.stockMovements,
      ],
    }));
    logActivity(user.id, 'Stock transferred', 'Inventory', `${transferForm.quantity} units`);
    setTransferModal(false);
  };

  const stockColumns = [
    { key: 'sku', label: 'SKU' },
    { key: 'name', label: 'Product' },
    { key: 'openingStock', label: 'Opening' },
    { key: 'stock', label: 'Current', render: (r) => <Badge variant={r.stock <= r.reorderLevel ? 'warning' : 'success'}>{r.stock}</Badge> },
    { key: 'reorderLevel', label: 'Reorder Level' },
    { key: 'valuation', label: 'Value', render: (r) => formatCurrency(r.stock * r.costPrice, store.settings.currency) },
    { key: 'batchNumber', label: 'Batch' },
    { key: 'expiryDate', label: 'Expiry', render: (r) => formatDate(r.expiryDate) },
    { key: 'location', label: 'Location' },
  ];

  const movementColumns = [
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'product', label: 'Product', render: (r) => store.products.find((p) => p.id === r.productId)?.name || '—' },
    { key: 'type', label: 'Type', render: (r) => <Badge>{r.type}</Badge> },
    { key: 'quantity', label: 'Qty', render: (r) => <span className={r.quantity < 0 ? 'text-danger' : 'text-success'}>{r.quantity > 0 ? '+' : ''}{r.quantity}</span> },
    { key: 'reference', label: 'Reference' },
    { key: 'notes', label: 'Notes' },
  ];

  const adjustmentColumns = [
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'product', label: 'Product', render: (r) => store.products.find((p) => p.id === r.productId)?.name },
    { key: 'type', label: 'Type', render: (r) => <Badge variant={r.type === 'damaged' ? 'danger' : 'default'}>{r.type}</Badge> },
    { key: 'quantity', label: 'Quantity' },
    { key: 'reason', label: 'Reason' },
  ];

  const productOptions = store.products.map((p) => ({ value: p.id, label: `${p.name} (${p.stock} in stock)` }));
  const branchOptions = store.branches.map((b) => ({ value: b.id, label: b.name }));

  return (
    <div>
      <PageHeader
        title="Inventory Management"
        subtitle={`Total valuation: ${formatCurrency(stockValue, store.settings.currency)}`}
        actions={
          <>
            <button className="btn btn-secondary" onClick={() => setTransferModal(true)}><ArrowRightLeft size={18} /> Transfer</button>
            <button className="btn btn-primary" onClick={() => setAdjModal(true)}><Plus size={18} /> Adjust Stock</button>
          </>
        }
      />

      <Tabs
        tabs={[
          { id: 'stock', label: 'Current Stock' },
          { id: 'movements', label: 'Movement History', count: store.stockMovements.length },
          { id: 'adjustments', label: 'Adjustments', count: store.stockAdjustments.length },
          { id: 'transfers', label: 'Transfers', count: store.stockTransfers.length },
          { id: 'audit', label: 'Audit' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'stock' && <Card><DataTable columns={stockColumns} data={store.products} /></Card>}
      {tab === 'movements' && <Card><DataTable columns={movementColumns} data={store.stockMovements} /></Card>}
      {tab === 'adjustments' && <Card><DataTable columns={adjustmentColumns} data={store.stockAdjustments} /></Card>}
      {tab === 'transfers' && (
        <Card>
          <DataTable
            columns={[
              { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
              { key: 'product', label: 'Product', render: (r) => store.products.find((p) => p.id === r.productId)?.name },
              { key: 'fromBranch', label: 'From', render: (r) => store.branches.find((b) => b.id === r.fromBranch)?.name },
              { key: 'toBranch', label: 'To', render: (r) => store.branches.find((b) => b.id === r.toBranch)?.name },
              { key: 'quantity', label: 'Quantity' },
              { key: 'status', label: 'Status', render: (r) => <Badge variant="success">{r.status}</Badge> },
            ]}
            data={store.stockTransfers}
            emptyMessage="No stock transfers yet"
          />
        </Card>
      )}
      {tab === 'audit' && (
        <Card title="Inventory Audit Summary">
          <div className="audit-grid">
            <div className="audit-item"><span>Total SKUs</span><strong>{store.products.length}</strong></div>
            <div className="audit-item"><span>Total Units</span><strong>{store.products.reduce((s, p) => s + p.stock, 0)}</strong></div>
            <div className="audit-item"><span>Total Value</span><strong>{formatCurrency(stockValue, store.settings.currency)}</strong></div>
            <div className="audit-item"><span>Low Stock Items</span><strong>{store.products.filter((p) => p.stock > 0 && p.stock <= p.reorderLevel).length}</strong></div>
            <div className="audit-item"><span>Out of Stock</span><strong>{store.products.filter((p) => p.stock === 0).length}</strong></div>
            <div className="audit-item"><span>Serial Tracked</span><strong>{store.products.filter((p) => p.serialTracked).length}</strong></div>
          </div>
        </Card>
      )}

      <Modal isOpen={adjModal} onClose={() => setAdjModal(false)} title="Stock Adjustment">
        <Select label="Product" required value={adjForm.productId} onChange={(e) => setAdjForm({ ...adjForm, productId: e.target.value })} options={productOptions} placeholder="Select product" />
        <Select label="Type" value={adjForm.type} onChange={(e) => setAdjForm({ ...adjForm, type: e.target.value })} options={[
          { value: 'adjustment', label: 'General Adjustment' },
          { value: 'damaged', label: 'Damaged Items' },
          { value: 'returned', label: 'Returned Items' },
        ]} />
        <Input label="Quantity" type="number" value={adjForm.quantity} onChange={(e) => setAdjForm({ ...adjForm, quantity: parseInt(e.target.value) || 0 })} />
        <Textarea label="Reason" value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setAdjModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleAdjustment}>Save Adjustment</button>
        </FormActions>
      </Modal>

      <Modal isOpen={transferModal} onClose={() => setTransferModal(false)} title="Stock Transfer">
        <Select label="Product" required value={transferForm.productId} onChange={(e) => setTransferForm({ ...transferForm, productId: e.target.value })} options={productOptions} placeholder="Select product" />
        <FormRow>
          <Select label="From Branch" value={transferForm.fromBranch} onChange={(e) => setTransferForm({ ...transferForm, fromBranch: e.target.value })} options={branchOptions} />
          <Select label="To Branch" required value={transferForm.toBranch} onChange={(e) => setTransferForm({ ...transferForm, toBranch: e.target.value })} options={branchOptions} placeholder="Select branch" />
        </FormRow>
        <Input label="Quantity" type="number" value={transferForm.quantity} onChange={(e) => setTransferForm({ ...transferForm, quantity: parseInt(e.target.value) || 0 })} />
        <Textarea label="Notes" value={transferForm.notes} onChange={(e) => setTransferForm({ ...transferForm, notes: e.target.value })} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setTransferModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleTransfer}>Transfer Stock</button>
        </FormActions>
      </Modal>
    </div>
  );
};

export default Inventory;
