import React, { useState, useMemo } from 'react';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, SearchBar } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { Modal, ConfirmDialog } from '../components/common/Modal';
import { Input, Select, Textarea, FormRow, FormActions } from '../components/common/Form';
import { formatCurrency, generateId, generateBarcode } from '../utils/formatters';
import { CATEGORIES, SUBCATEGORIES, UNITS } from '../utils/constants';

const emptyProduct = {
  name: '', sku: '', barcode: '', category: '', subcategory: '', brand: '',
  unit: 'Each', costPrice: 0, sellingPrice: 0, taxRate: 15, stock: 0,
  openingStock: 0, reorderLevel: 10, location: '', description: '', branchId: 'br_main',
  batchNumber: '', expiryDate: '', serialTracked: false,
};

const Products = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyProduct);

  const filtered = useMemo(() => {
    return store.products.filter((p) => {
      const matchSearch = !search || [p.name, p.sku, p.barcode, p.brand].some((f) =>
        f.toLowerCase().includes(search.toLowerCase())
      );
      const matchCat = !categoryFilter || p.category === categoryFilter;
      return matchSearch && matchCat;
    });
  }, [store.products, search, categoryFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyProduct, barcode: generateBarcode(), taxRate: store.settings.taxRate });
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditing(product.id);
    setForm({ ...product, expiryDate: product.expiryDate || '' });
    setModalOpen(true);
  };

  const handleSave = () => {
    if (!form.name || !form.category) return;
    update((prev) => {
      const products = editing
        ? prev.products.map((p) => (p.id === editing ? { ...p, ...form, id: editing } : p))
        : [...prev.products, { ...form, id: generateId('prd'), image: '' }];
      return { ...prev, products };
    });
    logActivity(user.id, editing ? 'Product updated' : 'Product added', 'Products', form.name);
    setModalOpen(false);
  };

  const handleDelete = (id) => {
    update((prev) => ({ ...prev, products: prev.products.filter((p) => p.id !== id) }));
    logActivity(user.id, 'Product deleted', 'Products', id);
  };

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const columns = [
    { key: 'sku', label: 'SKU', width: '90px' },
    { key: 'name', label: 'Product' },
    { key: 'category', label: 'Category' },
    { key: 'brand', label: 'Brand' },
    { key: 'stock', label: 'Stock', render: (r) => (
      <Badge variant={r.stock === 0 ? 'danger' : r.stock <= r.reorderLevel ? 'warning' : 'success'}>
        {r.stock} {r.unit}
      </Badge>
    )},
    { key: 'costPrice', label: 'Cost', render: (r) => formatCurrency(r.costPrice, store.settings.currency) },
    { key: 'sellingPrice', label: 'Price', render: (r) => formatCurrency(r.sellingPrice, store.settings.currency) },
    { key: 'location', label: 'Location' },
    { key: 'actions', label: 'Actions', render: (r) => (
      <div className="action-btns">
        <button className="btn-icon" onClick={() => openEdit(r)} title="Edit"><Edit2 size={16} /></button>
        <button className="btn-icon danger" onClick={() => setDeleteId(r.id)} title="Delete"><Trash2 size={16} /></button>
      </div>
    )},
  ];

  const subcats = form.category ? (SUBCATEGORIES[form.category] || []) : [];

  return (
    <div>
      <PageHeader
        title="Product Management"
        subtitle="Manage your hardware store products"
        actions={<button className="btn btn-primary" onClick={openAdd}><Plus size={18} /> Add Product</button>}
      />

      <Card>
        <div className="filters-row">
          <SearchBar value={search} onChange={setSearch} placeholder="Search by name, SKU, barcode, brand..." />
          <select className="form-select filter-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <DataTable columns={columns} data={filtered} />
      </Card>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Product' : 'Add Product'} size="lg">
        <FormRow>
          <Input label="Product Name" required value={form.name} onChange={(e) => set('name', e.target.value)} />
          <Input label="SKU" value={form.sku} onChange={(e) => set('sku', e.target.value)} />
        </FormRow>
        <FormRow>
          <Input label="Barcode" value={form.barcode} onChange={(e) => set('barcode', e.target.value)} />
          <Input label="Brand" value={form.brand} onChange={(e) => set('brand', e.target.value)} />
        </FormRow>
        <FormRow>
          <Select label="Category" required value={form.category} onChange={(e) => set('category', e.target.value)} options={CATEGORIES} placeholder="Select category" />
          <Select label="Subcategory" value={form.subcategory} onChange={(e) => set('subcategory', e.target.value)} options={subcats} placeholder="Select subcategory" />
        </FormRow>
        <FormRow>
          <Select label="Unit" value={form.unit} onChange={(e) => set('unit', e.target.value)} options={UNITS} />
          <Input label="Store Location" value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="e.g. Aisle A1" />
        </FormRow>
        <FormRow>
          <Input label="Cost Price" type="number" step="0.01" value={form.costPrice} onChange={(e) => set('costPrice', parseFloat(e.target.value) || 0)} />
          <Input label="Selling Price" type="number" step="0.01" value={form.sellingPrice} onChange={(e) => set('sellingPrice', parseFloat(e.target.value) || 0)} />
          <Input label="VAT/Tax %" type="number" value={form.taxRate} onChange={(e) => set('taxRate', parseFloat(e.target.value) || 0)} />
        </FormRow>
        <FormRow>
          <Input label="Current Stock" type="number" value={form.stock} onChange={(e) => set('stock', parseInt(e.target.value) || 0)} />
          <Input label="Opening Stock" type="number" value={form.openingStock} onChange={(e) => set('openingStock', parseInt(e.target.value) || 0)} />
          <Input label="Reorder Level" type="number" value={form.reorderLevel} onChange={(e) => set('reorderLevel', parseInt(e.target.value) || 0)} />
        </FormRow>
        <FormRow>
          <Input label="Batch Number" value={form.batchNumber} onChange={(e) => set('batchNumber', e.target.value)} />
          <Input label="Expiry Date" type="date" value={form.expiryDate} onChange={(e) => set('expiryDate', e.target.value)} />
        </FormRow>
        <Textarea label="Description" value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} />
        <label className="checkbox-label">
          <input type="checkbox" checked={form.serialTracked} onChange={(e) => set('serialTracked', e.target.checked)} />
          Serial number tracking
        </label>
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>{editing ? 'Update' : 'Add'} Product</button>
        </FormActions>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => handleDelete(deleteId)}
        title="Delete Product"
        message="Are you sure you want to delete this product? This action cannot be undone."
      />
    </div>
  );
};

export default Products;
