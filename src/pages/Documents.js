import React from 'react';
import { FileText, Download } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PageHeader } from '../components/common/Table';
import { Card } from '../components/common/Card';
import { exportToCSV } from '../utils/export';
import { formatCurrency } from '../utils/formatters';

const Documents = () => {
  const { store } = useStore();

  const exportSales = () => exportToCSV(store.sales, 'sales-export');
  const exportProducts = () => exportToCSV(store.products, 'products-export');

  return (
    <div>
      <PageHeader title="Document Management" subtitle="Generate and export invoices, quotes, purchase orders, and receipts" />
      <div className="stats-grid">
        <Card title="Invoices & Receipts">
          <p className="text-muted">Generate printable invoices and receipts directly from the sales screen.</p>
          <button className="btn btn-primary" onClick={exportSales}><Download size={16} /> Export Sales CSV</button>
        </Card>
        <Card title="Purchase Orders">
          <p className="text-muted">Export supplier purchase orders and documents for accounting records.</p>
          <button className="btn btn-secondary" onClick={exportProducts}><Download size={16} /> Export Products CSV</button>
        </Card>
      </div>
      <Card title="Quick Overview">
        <div className="detail-grid">
          <div><strong>Total Sales Documents:</strong> {store.sales.length}</div>
          <div><strong>Total Quotes:</strong> {store.quotes.length}</div>
          <div><strong>Total Purchase Orders:</strong> {store.purchaseOrders.length}</div>
          <div><strong>Revenue Covered:</strong> {formatCurrency(store.sales.reduce((sum, sale) => sum + sale.total, 0), store.settings.currency)}</div>
        </div>
      </Card>
    </div>
  );
};

export default Documents;
