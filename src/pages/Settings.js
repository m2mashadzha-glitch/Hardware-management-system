import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/common/Table';
import { Card } from '../components/common/Card';
import { Input, Select, FormRow, FormActions, Textarea } from '../components/common/Form';

const Settings = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [form, setForm] = useState(store.settings);

  const saveSettings = () => {
    update((prev) => ({ ...prev, settings: { ...prev.settings, ...form } }));
    logActivity(user.id, 'Settings updated', 'Settings', 'Store settings updated');
  };

  return (
    <div>
      <PageHeader title="Settings" subtitle="Configure your hardware store details, tax, and notifications" />
      <Card>
        <FormRow>
          <Input label="Store Name" value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} />
          <Input label="Tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
        </FormRow>
        <FormRow>
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </FormRow>
        <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <FormRow>
          <Input label="Tax Rate (%)" type="number" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: parseFloat(e.target.value) || 0 })} />
          <Select label="Currency" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} options={['ZAR', 'USD', 'ZWL', 'EUR', 'GBP']} />
        </FormRow>
        <Input label="Low Stock Threshold" type="number" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: parseInt(e.target.value) || 0 })} />
        <Textarea label="Receipt Footer" value={form.receiptFooter} onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })} rows={3} />
        <FormActions>
          <button className="btn btn-primary" onClick={saveSettings}><Save size={16} /> Save Settings</button>
        </FormActions>
      </Card>
    </div>
  );
};

export default Settings;
