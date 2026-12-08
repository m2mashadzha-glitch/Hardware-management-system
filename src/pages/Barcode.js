import React, { useState } from 'react';
import { Scan, Printer, Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PageHeader, DataTable } from '../components/common/Table';
import { Card } from '../components/common/Card';
import { Input, Select, FormActions } from '../components/common/Form';
import { formatCurrency, generateBarcode } from '../utils/formatters';
import { printDocument } from '../utils/export';

const Barcode = () => {
  const { store, update } = useStore();
  const [scanInput, setScanInput] = useState('');
  const [scannedProduct, setScannedProduct] = useState(null);
  const [countMode, setCountMode] = useState(false);
  const [countList, setCountList] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');

  const handleScan = () => {
    const product = store.products.find((p) => p.barcode === scanInput || p.sku === scanInput);
    if (product) {
      setScannedProduct(product);
      if (countMode) {
        setCountList((prev) => {
          const existing = prev.find((i) => i.productId === product.id);
          if (existing) {
            return prev.map((i) => i.productId === product.id ? { ...i, counted: i.counted + 1 } : i);
          }
          return [...prev, { productId: product.id, name: product.name, system: product.stock, counted: 1 }];
        });
      }
    } else {
      setScannedProduct(null);
    }
  };

  const generateForProduct = () => {
    if (!selectedProduct) return;
    const barcode = generateBarcode();
    update((prev) => ({
      ...prev,
      products: prev.products.map((p) => p.id === selectedProduct ? { ...p, barcode } : p),
    }));
  };

  const printLabels = (product) => {
    printDocument('Barcode Label', `
      <div style="text-align:center;padding:20px;border:1px solid #000;width:250px">
        <h3>${store.settings.storeName}</h3>
        <p><strong>${product.name}</strong></p>
        <p>SKU: ${product.sku}</p>
        <p style="font-size:24px;letter-spacing:4px;font-family:monospace">${product.barcode}</p>
        <p>${formatCurrency(product.sellingPrice, store.settings.currency)}</p>
      </div>
    `);
  };

  return (
    <div>
      <PageHeader title="Barcode System" subtitle="Generate, scan, and print barcode labels" />

      <div className="dashboard-grid">
        <Card title="Scan Product">
          <div className="barcode-scan-area">
            <Input placeholder="Scan or enter barcode/SKU..." value={scanInput} onChange={(e) => setScanInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleScan()} />
            <button className="btn btn-primary" onClick={handleScan}><Scan size={18} /> Scan</button>
          </div>
          {scannedProduct && (
            <div className="scan-result">
              <h4>{scannedProduct.name}</h4>
              <p>SKU: {scannedProduct.sku} | Barcode: {scannedProduct.barcode}</p>
              <p>Price: {formatCurrency(scannedProduct.sellingPrice, store.settings.currency)} | Stock: {scannedProduct.stock}</p>
              <button className="btn btn-secondary" onClick={() => printLabels(scannedProduct)}><Printer size={16} /> Print Label</button>
            </div>
          )}
        </Card>

        <Card title="Generate Barcode">
          <Select label="Product" value={selectedProduct} onChange={(e) => setSelectedProduct(e.target.value)}
            options={store.products.map((p) => ({ value: p.id, label: `${p.name} (${p.barcode || 'no barcode'})` }))} placeholder="Select product" />
          <FormActions>
            <button className="btn btn-primary" onClick={generateForProduct}><Plus size={18} /> Generate Barcode</button>
          </FormActions>
        </Card>
      </div>

      <Card title="Inventory Counting" actions={
        <button className={`btn btn-sm ${countMode ? 'btn-danger' : 'btn-secondary'}`} onClick={() => { setCountMode(!countMode); setCountList([]); }}>
          {countMode ? 'Stop Counting' : 'Start Count'}
        </button>
      }>
        {countMode && <p className="text-muted">Scan products to count inventory. System stock vs counted stock will be compared.</p>}
        <DataTable
          columns={[
            { key: 'name', label: 'Product' },
            { key: 'barcode', label: 'Barcode' },
            { key: 'sku', label: 'SKU' },
            { key: 'stock', label: 'System Stock' },
            { key: 'actions', label: '', render: (r) => <button className="btn btn-sm btn-secondary" onClick={() => printLabels(r)}><Printer size={14} /></button> },
          ]}
          data={store.products}
        />
        {countList.length > 0 && (
          <>
            <h4>Count Results</h4>
            <DataTable columns={[
              { key: 'name', label: 'Product' },
              { key: 'system', label: 'System' },
              { key: 'counted', label: 'Counted' },
              { key: 'variance', label: 'Variance', render: (r) => <span className={r.counted !== r.system ? 'text-danger' : 'text-success'}>{r.counted - r.system}</span> },
            ]} data={countList} />
          </>
        )}
      </Card>
    </div>
  );
};

export default Barcode;
