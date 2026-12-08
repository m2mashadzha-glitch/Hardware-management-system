import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, Tabs } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, Select, FormActions } from '../components/common/Form';
import { formatCurrency, generateId } from '../utils/formatters';

const Pricing = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [tab, setTab] = useState('products');
  const [promoModal, setPromoModal] = useState(false);
  const [discountModal, setDiscountModal] = useState(false);
  const [promoForm, setPromoForm] = useState({ name: '', type: 'percentage', value: 0, productIds: [], startDate: '', endDate: '', isActive: true });
  const [discountForm, setDiscountForm] = useState({ name: '', type: 'percentage', value: 0, minAmount: 0, isActive: true });

  const updatePrice = (productId, field, value) => {
    update((prev) => ({
      ...prev,
      products: prev.products.map((p) => p.id === productId ? { ...p, [field]: parseFloat(value) || 0 } : p),
    }));
    logActivity(user.id, 'Price updated', 'Pricing', `${field} for ${productId}`);
  };

  const savePromo = () => {
    update((prev) => ({
      ...prev,
      promotions: [{ id: generateId('prom'), ...promoForm }, ...prev.promotions],
    }));
    setPromoModal(false);
  };

  const saveDiscount = () => {
    update((prev) => ({
      ...prev,
      discountRules: [{ id: generateId('disc'), ...discountForm, customerIds: [] }, ...prev.discountRules],
    }));
    setDiscountModal(false);
  };

  return (
    <div>
      <PageHeader
        title="Pricing Management"
        subtitle="Manage product pricing, discounts, and promotions"
        actions={
          <>
            {tab === 'promotions' && <button className="btn btn-secondary" onClick={() => setPromoModal(true)}><Plus size={18} /> Add Promotion</button>}
            {tab === 'discounts' && <button className="btn btn-secondary" onClick={() => setDiscountModal(true)}><Plus size={18} /> Add Discount Rule</button>}
          </>
        }
      />

      <Tabs tabs={[
        { id: 'products', label: 'Product Pricing' },
        { id: 'promotions', label: 'Promotions', count: store.promotions.length },
        { id: 'discounts', label: 'Discount Rules', count: store.discountRules.length },
        { id: 'tiers', label: 'Wholesale / Bulk', count: store.pricingTiers.length },
      ]} active={tab} onChange={setTab} />

      {tab === 'products' && (
        <Card>
          <DataTable columns={[
            { key: 'name', label: 'Product' },
            { key: 'costPrice', label: 'Cost Price', render: (r) => (
              <input type="number" className="inline-edit" value={r.costPrice} onChange={(e) => updatePrice(r.id, 'costPrice', e.target.value)} step="0.01" />
            )},
            { key: 'sellingPrice', label: 'Selling Price', render: (r) => (
              <input type="number" className="inline-edit" value={r.sellingPrice} onChange={(e) => updatePrice(r.id, 'sellingPrice', e.target.value)} step="0.01" />
            )},
            { key: 'margin', label: 'Margin', render: (r) => {
              const margin = r.costPrice > 0 ? ((r.sellingPrice - r.costPrice) / r.costPrice * 100).toFixed(1) : 0;
              return <Badge variant={margin > 20 ? 'success' : 'warning'}>{margin}%</Badge>;
            }},
            { key: 'wholesale', label: 'Wholesale', render: (r) => formatCurrency(r.sellingPrice * 0.9, store.settings.currency) },
          ]} data={store.products} />
        </Card>
      )}

      {tab === 'promotions' && (
        <Card>
          <DataTable columns={[
            { key: 'name', label: 'Promotion' },
            { key: 'type', label: 'Type' },
            { key: 'value', label: 'Value', render: (r) => r.type === 'percentage' ? `${r.value}%` : formatCurrency(r.value, store.settings.currency) },
            { key: 'startDate', label: 'Start' },
            { key: 'endDate', label: 'End' },
            { key: 'isActive', label: 'Status', render: (r) => <Badge variant={r.isActive ? 'success' : 'default'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]} data={store.promotions} />
        </Card>
      )}

      {tab === 'discounts' && (
        <Card>
          <DataTable columns={[
            { key: 'name', label: 'Rule' },
            { key: 'type', label: 'Type' },
            { key: 'value', label: 'Discount', render: (r) => `${r.value}%` },
            { key: 'minAmount', label: 'Min Amount', render: (r) => formatCurrency(r.minAmount, store.settings.currency) },
            { key: 'isActive', label: 'Status', render: (r) => <Badge variant={r.isActive ? 'success' : 'default'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]} data={store.discountRules} />
        </Card>
      )}

      {tab === 'tiers' && (
        <Card>
          <DataTable columns={[
            { key: 'name', label: 'Tier' },
            { key: 'type', label: 'Type' },
            { key: 'discountPercent', label: 'Discount' },
            { key: 'minQuantity', label: 'Min Quantity' },
            { key: 'isActive', label: 'Status', render: (r) => <Badge variant={r.isActive ? 'success' : 'default'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
          ]} data={store.pricingTiers} />
        </Card>
      )}

      <Modal isOpen={promoModal} onClose={() => setPromoModal(false)} title="Add Promotion">
        <Input label="Name" value={promoForm.name} onChange={(e) => setPromoForm({ ...promoForm, name: e.target.value })} />
        <Select label="Type" value={promoForm.type} onChange={(e) => setPromoForm({ ...promoForm, type: e.target.value })} options={['percentage', 'fixed', 'bulk']} />
        <Input label="Value" type="number" value={promoForm.value} onChange={(e) => setPromoForm({ ...promoForm, value: parseFloat(e.target.value) || 0 })} />
        <Input label="Start Date" type="date" value={promoForm.startDate} onChange={(e) => setPromoForm({ ...promoForm, startDate: e.target.value })} />
        <Input label="End Date" type="date" value={promoForm.endDate} onChange={(e) => setPromoForm({ ...promoForm, endDate: e.target.value })} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setPromoModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={savePromo}>Save</button>
        </FormActions>
      </Modal>

      <Modal isOpen={discountModal} onClose={() => setDiscountModal(false)} title="Add Discount Rule">
        <Input label="Name" value={discountForm.name} onChange={(e) => setDiscountForm({ ...discountForm, name: e.target.value })} />
        <Input label="Discount %" type="number" value={discountForm.value} onChange={(e) => setDiscountForm({ ...discountForm, value: parseFloat(e.target.value) || 0 })} />
        <Input label="Minimum Amount" type="number" value={discountForm.minAmount} onChange={(e) => setDiscountForm({ ...discountForm, minAmount: parseFloat(e.target.value) || 0 })} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setDiscountModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={saveDiscount}>Save</button>
        </FormActions>
      </Modal>
    </div>
  );
};

export default Pricing;
