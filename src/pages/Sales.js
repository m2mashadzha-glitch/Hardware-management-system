import React, { useState, useMemo } from 'react';
import { ShoppingCart, Trash2, Printer, FileText, Scan } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, Tabs } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, Select, FormActions } from '../components/common/Form';
import { formatCurrency, formatDate, generateId } from '../utils/formatters';
import { PAYMENT_METHODS } from '../utils/constants';
import { printDocument } from '../utils/export';

const Sales = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [tab, setTab] = useState('pos');
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [customerId, setCustomerId] = useState('cus_003');
  const [discount, setDiscount] = useState(0);
  const [payments, setPayments] = useState([{ method: 'Cash', amount: 0 }]);
  const [quoteModal, setQuoteModal] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [confirmationError, setConfirmationError] = useState('');

  const addToCart = (product, qty = 1) => {
    if (product.stock < qty) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) => i.productId === product.id ? { ...i, quantity: i.quantity + qty } : i);
      }
      return [...prev, { productId: product.id, name: product.name, unitPrice: product.sellingPrice, quantity: qty, discount: 0 }];
    });
  };

  const removeFromCart = (productId) => setCart((prev) => prev.filter((i) => i.productId !== productId));

  const updateCartQty = (productId, qty) => {
    if (qty <= 0) return removeFromCart(productId);
    setCart((prev) => prev.map((i) => i.productId === productId ? { ...i, quantity: qty } : i));
  };

  const handleBarcodeScan = () => {
    const product = store.products.find((p) => p.barcode === barcodeInput);
    if (product) addToCart(product);
    setBarcodeInput('');
  };

  const filteredProducts = useMemo(() =>
    store.products.filter((p) => p.stock > 0 && (
      !search || [p.name, p.sku, p.barcode].some((f) => f.toLowerCase().includes(search.toLowerCase()))
    )), [store.products, search]);

  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity - i.discount, 0);
  const discountAmount = subtotal * (discount / 100);
  const taxable = subtotal - discountAmount;
  const tax = taxable * (store.settings.taxRate / 100);
  const total = taxable + tax;

  const completeSale = (type = 'invoice') => {
    if (!cart.length) return;
    const sale = {
      id: generateId('sal'),
      invoiceNumber: type === 'quote' ? `QUO-${Date.now().toString().slice(-6)}` : `INV-${Date.now().toString().slice(-6)}`,
      customerId,
      branchId: 'br_main',
      items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice, discount: i.discount })),
      subtotal, discount: discountAmount, tax, total,
      paymentMethod: payments[0]?.method || 'Cash',
      payments: type === 'invoice' ? payments.map((p) => ({ ...p, amount: p.amount || total })) : [],
      status: type === 'quote' ? 'pending' : 'completed',
      saleDate: new Date().toISOString().split('T')[0],
      soldBy: user.id,
      type,
    };

    if (type === 'quote') {
      update((prev) => ({ ...prev, quotes: [{ ...sale, quoteNumber: sale.invoiceNumber, quoteDate: sale.saleDate, validUntil: sale.saleDate, createdBy: user.id }, ...prev.quotes] }));
    } else {
      update((prev) => ({
        ...prev,
        sales: [sale, ...prev.sales],
        products: prev.products.map((p) => {
          const item = cart.find((i) => i.productId === p.id);
          return item ? { ...p, stock: p.stock - item.quantity } : p;
        }),
        customers: prev.customers.map((c) =>
          c.id === customerId ? { ...c, loyaltyPoints: c.loyaltyPoints + Math.floor(total / 10) } : c
        ),
        stockMovements: [
          ...cart.map((item) => ({
            id: generateId('sm'), productId: item.productId, type: 'sale', quantity: -item.quantity,
            reference: sale.invoiceNumber, branchId: 'br_main', date: sale.saleDate, notes: 'POS sale', userId: user.id,
          })),
          ...prev.stockMovements,
        ],
      }));
    }
    logActivity(user.id, type === 'quote' ? 'Quote created' : 'Sale completed', 'Sales', `${sale.invoiceNumber} - ${formatCurrency(total, store.settings.currency)}`);
    setCart([]);
    setDiscount(0);
    setPayments([{ method: 'Cash', amount: 0 }]);
  };

  const printReceipt = (sale) => {
    const customer = store.customers.find((c) => c.id === sale.customerId);
    const items = sale.items.map((i) => {
      const prod = store.products.find((p) => p.id === i.productId);
      return `<tr><td>${prod?.name}</td><td>${i.quantity}</td><td>${formatCurrency(i.unitPrice, store.settings.currency)}</td><td>${formatCurrency(i.quantity * i.unitPrice, store.settings.currency)}</td></tr>`;
    }).join('');
    printDocument('Receipt', `
      <div class="header"><h1>${store.settings.storeName}</h1><p>${store.settings.address}</p><p>${store.settings.phone}</p></div>
      <p><strong>Invoice:</strong> ${sale.invoiceNumber}<br><strong>Date:</strong> ${formatDate(sale.saleDate)}<br><strong>Customer:</strong> ${customer?.name || 'Walk-in'}</p>
      <table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead><tbody>${items}</tbody></table>
      <p><strong>Subtotal:</strong> ${formatCurrency(sale.subtotal, store.settings.currency)}<br>
      <strong>Tax:</strong> ${formatCurrency(sale.tax, store.settings.currency)}<br>
      <strong>Total:</strong> ${formatCurrency(sale.total, store.settings.currency)}</p>
      <p style="text-align:center;margin-top:20px">${store.settings.receiptFooter}</p>
    `);
  };

  const convertQuote = (quoteId) => {
    const quote = store.quotes.find((q) => q.id === quoteId);
    if (!quote) return;
    const sale = { ...quote, id: generateId('sal'), invoiceNumber: `INV-${Date.now().toString().slice(-6)}`, type: 'invoice', status: 'completed', payments: [{ method: 'Cash', amount: quote.total }] };
    update((prev) => ({
      ...prev,
      sales: [sale, ...prev.sales],
      quotes: prev.quotes.map((q) => q.id === quoteId ? { ...q, status: 'converted' } : q),
      products: prev.products.map((p) => {
        const item = quote.items.find((i) => i.productId === p.id);
        return item ? { ...p, stock: p.stock - item.quantity } : p;
      }),
    }));
    logActivity(user.id, 'Quote converted', 'Sales', sale.invoiceNumber);
  };

  const confirmOnlinePayment = (saleId) => {
    const sale = store.sales.find((entry) => entry.id === saleId);
    if (!sale || sale.status !== 'pending_payment' || sale.orderSource !== 'online') return;

    const unavailableItem = sale.items.find((item) => {
      const product = store.products.find((entry) => entry.id === item.productId);
      return !product || product.stock < item.quantity;
    });
    if (unavailableItem) {
      const product = store.products.find((entry) => entry.id === unavailableItem.productId);
      setConfirmationError(
        `${product?.name || 'A product'} does not have enough stock to confirm order ${sale.invoiceNumber}.`
      );
      return;
    }

    setConfirmationError('');
    update((previous) => ({
      ...previous,
      sales: previous.sales.map((entry) => (
        entry.id === saleId
          ? { ...entry, status: 'completed', payments: [{ method: entry.paymentMethod, amount: entry.total }], paymentConfirmedBy: user.id, paymentConfirmedAt: new Date().toISOString() }
          : entry
      )),
      products: previous.products.map((product) => {
        const item = sale.items.find((line) => line.productId === product.id);
        return item ? { ...product, stock: product.stock - item.quantity } : product;
      }),
      customers: previous.customers.map((customer) => (
        customer.id === sale.customerId
          ? { ...customer, loyaltyPoints: customer.loyaltyPoints + Math.floor(sale.total / 10) }
          : customer
      )),
      stockMovements: [
        ...sale.items.map((item) => ({
          id: generateId('sm'),
          productId: item.productId,
          type: 'sale',
          quantity: -item.quantity,
          reference: sale.invoiceNumber,
          branchId: sale.branchId,
          date: sale.saleDate,
          notes: 'Confirmed online customer order',
          userId: user.id,
        })),
        ...previous.stockMovements,
      ],
    }));
    logActivity(user.id, 'Online payment confirmed', 'Sales', sale.invoiceNumber);
  };

  const salesColumns = [
    { key: 'invoiceNumber', label: 'Invoice' },
    { key: 'customer', label: 'Customer', render: (r) => store.customers.find((c) => c.id === r.customerId)?.name },
    { key: 'total', label: 'Total', render: (r) => formatCurrency(r.total, store.settings.currency) },
    { key: 'paymentMethod', label: 'Payment' },
    { key: 'status', label: 'Status', render: (r) => (
      <Badge variant={r.status === 'pending_payment' ? 'warning' : 'success'}>
        {r.status === 'pending_payment' ? 'Awaiting payment confirmation' : r.status}
      </Badge>
    ) },
    { key: 'saleDate', label: 'Date', render: (r) => formatDate(r.saleDate) },
    { key: 'actions', label: 'Actions', render: (r) => (
      r.status === 'pending_payment' && r.orderSource === 'online'
        ? <button className="btn btn-sm btn-primary" onClick={() => confirmOnlinePayment(r.id)}>Confirm payment</button>
        : <button className="btn btn-sm btn-secondary" onClick={() => printReceipt(r)}><Printer size={14} /> Print</button>
    ) },
  ];

  return (
    <div>
      <PageHeader title="Sales Management" subtitle="Point of Sale & Sales History" />

      <Tabs tabs={[
        { id: 'pos', label: 'Point of Sale' },
        { id: 'history', label: 'Sales History', count: store.sales.length },
        { id: 'quotes', label: 'Quotes', count: store.quotes.length },
        { id: 'laybye', label: 'Lay-bye', count: store.layByes.length },
      ]} active={tab} onChange={setTab} />

      {tab === 'pos' && (
        <div className="pos-layout">
          <div className="pos-products">
            <Card title="Products">
              <div className="pos-search-row">
                <Input placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} />
                <div className="barcode-scan">
                  <Input placeholder="Scan barcode..." value={barcodeInput} onChange={(e) => setBarcodeInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleBarcodeScan()} />
                  <button className="btn btn-secondary" onClick={handleBarcodeScan}><Scan size={18} /></button>
                </div>
              </div>
              <div className="product-grid">
                {filteredProducts.map((p) => (
                  <button key={p.id} className="product-card" onClick={() => addToCart(p)}>
                    <span className="product-name">{p.name}</span>
                    <span className="product-price">{formatCurrency(p.sellingPrice, store.settings.currency)}</span>
                    <span className="product-stock">{p.stock} in stock</span>
                  </button>
                ))}
              </div>
            </Card>
          </div>

          <div className="pos-cart">
            <Card title={<><ShoppingCart size={20} /> Cart ({cart.length})</>}>
              <Select label="Customer" value={customerId} onChange={(e) => setCustomerId(e.target.value)}
                options={store.customers.map((c) => ({ value: c.id, label: c.name }))} />
              {cart.length === 0 ? (
                <p className="text-muted text-center">Cart is empty. Add products to begin.</p>
              ) : (
                <div className="cart-items">
                  {cart.map((item) => (
                    <div key={item.productId} className="cart-item">
                      <div className="cart-item-info">
                        <strong>{item.name}</strong>
                        <span>{formatCurrency(item.unitPrice, store.settings.currency)}</span>
                      </div>
                      <div className="cart-item-controls">
                        <button onClick={() => updateCartQty(item.productId, item.quantity - 1)}>-</button>
                        <span>{item.quantity}</span>
                        <button onClick={() => updateCartQty(item.productId, item.quantity + 1)}>+</button>
                        <button className="btn-icon danger" onClick={() => removeFromCart(item.productId)}><Trash2 size={14} /></button>
                      </div>
                      <span className="cart-item-total">{formatCurrency(item.unitPrice * item.quantity, store.settings.currency)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="cart-summary">
                <div className="summary-row"><span>Subtotal</span><span>{formatCurrency(subtotal, store.settings.currency)}</span></div>
                <div className="summary-row">
                  <span>Discount %</span>
                  <input type="number" className="discount-input" value={discount} onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)} min="0" max="100" />
                </div>
                {discount > 0 && <div className="summary-row"><span>Discount</span><span>-{formatCurrency(discountAmount, store.settings.currency)}</span></div>}
                <div className="summary-row"><span>Tax ({store.settings.taxRate}%)</span><span>{formatCurrency(tax, store.settings.currency)}</span></div>
                <div className="summary-row total"><span>Total</span><span>{formatCurrency(total, store.settings.currency)}</span></div>
              </div>

              <div className="payment-section">
                <label>Payment Method</label>
                {payments.map((p, idx) => (
                  <div key={idx} className="payment-row">
                    <select value={p.method} onChange={(e) => {
                      const updated = [...payments];
                      updated[idx].method = e.target.value;
                      setPayments(updated);
                    }}>
                      {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <input type="number" placeholder="Amount" value={p.amount || ''} onChange={(e) => {
                      const updated = [...payments];
                      updated[idx].amount = parseFloat(e.target.value) || 0;
                      setPayments(updated);
                    }} />
                  </div>
                ))}
                <button className="btn btn-sm btn-secondary" onClick={() => setPayments([...payments, { method: 'Cash', amount: 0 }])}>+ Split Payment</button>
              </div>

              <FormActions>
                <button className="btn btn-secondary" onClick={() => completeSale('quote')} disabled={!cart.length}><FileText size={18} /> Quote</button>
                <button className="btn btn-primary btn-block" onClick={() => completeSale('invoice')} disabled={!cart.length}>Complete Sale</button>
              </FormActions>
            </Card>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <Card>
          {confirmationError && <div className="alert alert-error" role="alert">{confirmationError}</div>}
          <DataTable columns={salesColumns} data={store.sales} />
        </Card>
      )}
      {tab === 'quotes' && (
        <Card>
          <DataTable
            columns={[
              { key: 'quoteNumber', label: 'Quote #', render: (r) => r.quoteNumber || r.invoiceNumber },
              { key: 'customer', label: 'Customer', render: (r) => store.customers.find((c) => c.id === r.customerId)?.name },
              { key: 'total', label: 'Total', render: (r) => formatCurrency(r.total, store.settings.currency) },
              { key: 'status', label: 'Status', render: (r) => <Badge variant={r.status === 'converted' ? 'success' : 'warning'}>{r.status}</Badge> },
              { key: 'actions', label: '', render: (r) => r.status === 'pending' && <button className="btn btn-sm btn-primary" onClick={() => convertQuote(r.id)}>Convert to Invoice</button> },
            ]}
            data={store.quotes}
          />
        </Card>
      )}
      {tab === 'laybye' && <Card><p className="text-muted text-center">No active lay-bye orders. Create one from the POS by selecting Lay-bye payment.</p></Card>}
    </div>
  );
};

export default Sales;
