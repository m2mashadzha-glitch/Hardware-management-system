import React, { useEffect, useState } from 'react';
import { LogOut, Minus, Plus, Save, Search, ShoppingCart, Trash2, Wrench } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { Card } from '../components/common/Card';
import { DataTable, SearchBar } from '../components/common/Table';
import { formatCurrency, formatDate, generateId } from '../utils/formatters';
import { PAYMENT_METHODS } from '../utils/constants';

const CustomerPortal = () => {
  const { user, setUser, logout } = useAuth();
  const { store, update, logActivity } = useStore();
  const navigate = useNavigate();
  const customer = store.customers.find((entry) => entry.id === user.customerId);
  const [profile, setProfile] = useState(() => ({
    name: customer?.name || user.name,
    phone: customer?.phone || user.phone || '',
    email: customer?.email || user.email || '',
    address: customer?.address || '',
  }));
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutMessage, setCheckoutMessage] = useState('');

  useEffect(() => {
    try {
      const pendingCart = JSON.parse(sessionStorage.getItem('pending_public_cart') || '[]');
      if (pendingCart.length) {
        setCart(pendingCart.map((item) => {
          const product = store.products.find((entry) => entry.id === item.productId);
          return product
            ? { ...item, name: product.name, unitPrice: product.sellingPrice, discount: 0 }
            : item;
        }));
      }
    } catch {
      setCart([]);
    } finally {
      sessionStorage.removeItem('pending_public_cart');
    }
  }, [store.products]);

  if (!customer) {
    return <div className="alert alert-error" role="alert">Your customer profile could not be found. Please contact the store for assistance.</div>;
  }

  const handleProfileSave = (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    const digits = profile.phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setError('Enter a valid phone number between 7 and 15 digits.');
      return;
    }

    const duplicatePhone = store.customers.some((entry) => (
      entry.id !== customer.id && entry.phone.replace(/\D/g, '') === digits
    ));
    if (duplicatePhone) {
      setError('That phone number is already linked to another customer account.');
      return;
    }
    const duplicateEmail = profile.email.trim() && store.customers.some((entry) => (
      entry.id !== customer.id && entry.email?.toLowerCase() === profile.email.trim().toLowerCase()
    ));
    if (duplicateEmail) {
      setError('That email address is already linked to another customer account.');
      return;
    }

    const updatedUser = {
      ...user,
      name: profile.name.trim(),
      phone: profile.phone.trim(),
      email: profile.email.trim(),
    };
    update((previous) => ({
      ...previous,
      customers: previous.customers.map((entry) => (
        entry.id === customer.id ? { ...entry, ...profile, phone: updatedUser.phone, email: updatedUser.email } : entry
      )),
      users: previous.users.map((entry) => (
        entry.id === user.id ? { ...entry, ...updatedUser } : entry
      )),
    }));
    setUser(updatedUser);
    sessionStorage.setItem('hw_user', JSON.stringify(updatedUser));
    logActivity(user.id, 'Customer profile updated', 'Customer Portal', updatedUser.name);
    setMessage('Your profile has been updated.');
  };

  const handleLogout = () => {
    logout(logActivity);
    navigate('/login', { replace: true });
  };

  const products = store.products.filter((product) => (
    !search || [product.name, product.sku, product.category, product.brand]
      .some((value) => value?.toLowerCase().includes(search.toLowerCase()))
  ));
  const purchases = store.sales
    .filter((sale) => sale.customerId === customer.id)
    .sort((a, b) => new Date(b.saleDate) - new Date(a.saleDate));
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const tax = subtotal * (store.settings.taxRate / 100);
  const total = subtotal + tax;

  const addToCart = (product) => {
    setCheckoutError('');
    setCheckoutMessage('');
    const existing = cart.find((item) => item.productId === product.id);
    if (product.stock < 1) {
      setCheckoutError(`${product.name} is currently out of stock.`);
      return;
    }
    if (existing && existing.quantity >= product.stock) {
      setCheckoutError(`Only ${product.stock} ${product.unit} available for ${product.name}.`);
      return;
    }
    setCart((current) => {
      const currentItem = current.find((item) => item.productId === product.id);
      return currentItem
        ? current.map((item) => (
          item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item
        ))
        : [...current, {
        productId: product.id,
        name: product.name,
        unitPrice: product.sellingPrice,
        quantity: 1,
        discount: 0,
        }];
    });
  };

  const updateCartQuantity = (productId, quantity) => {
    const product = store.products.find((entry) => entry.id === productId);
    if (!product) return;
    if (quantity < 1) {
      setCart((current) => current.filter((item) => item.productId !== productId));
      return;
    }
    if (quantity > product.stock) {
      setCheckoutError(`Only ${product.stock} ${product.unit} available for ${product.name}.`);
      return;
    }
    setCheckoutError('');
    setCart((current) => current.map((item) => (
      item.productId === productId ? { ...item, quantity } : item
    )));
  };

  const placeOrder = (event) => {
    event.preventDefault();
    setCheckoutError('');
    setCheckoutMessage('');
    if (!cart.length) {
      setCheckoutError('Add at least one product before checkout.');
      return;
    }

    const unavailableItem = cart.find((item) => {
      const product = store.products.find((entry) => entry.id === item.productId);
      return !product || product.stock < item.quantity;
    });
    if (unavailableItem) {
      setCheckoutError(`${unavailableItem.name} no longer has enough stock. Please update your cart.`);
      return;
    }

    const saleDate = new Date().toISOString().split('T')[0];
    const sale = {
      id: generateId('sal'),
      invoiceNumber: `WEB-${Date.now().toString().slice(-8)}`,
      customerId: customer.id,
      branchId: 'br_main',
      items: cart.map(({ productId, quantity, unitPrice, discount }) => ({
        productId,
        quantity,
        unitPrice,
        discount,
      })),
      subtotal,
      discount: 0,
      tax,
      total,
      paymentMethod,
      payments: [],
      status: 'pending_payment',
      saleDate,
      soldBy: user.id,
      type: 'invoice',
      orderSource: 'online',
    };

    update((previous) => ({ ...previous, sales: [sale, ...previous.sales] }));
    logActivity(user.id, 'Online order placed', 'Sales', `${sale.invoiceNumber} - ${formatCurrency(total, store.settings.currency)}`);
    setCart([]);
    setCheckoutMessage(`Order ${sale.invoiceNumber} is placed. The store will confirm your ${paymentMethod} payment before processing it.`);
  };

  return (
    <div className="customer-portal">
      <header className="customer-portal-header">
        <div className="customer-portal-brand">
          <Wrench size={28} />
          <div>
            <strong>{store.settings.storeName}</strong>
            <span>Customer account</span>
          </div>
        </div>
        <button className="btn btn-secondary" onClick={handleLogout}><LogOut size={16} /> Sign out</button>
      </header>

      <main className="customer-portal-content">
        <div className="customer-welcome">
          <h1>Welcome, {customer.name}</h1>
          <p>Browse our products, manage your details, and keep track of your purchases.</p>
        </div>

        <Card title="Products and prices">
          <div className="customer-product-search">
            <Search size={18} />
            <SearchBar value={search} onChange={setSearch} placeholder="Search products..." />
          </div>
          <div className="customer-product-grid">
            {products.map((product) => (
              <article className="customer-product-card" key={product.id}>
                <span className="customer-product-category">{product.category}</span>
                <h3>{product.name}</h3>
                <p>{product.description || product.brand || 'Quality hardware and building supplies.'}</p>
                <strong>{formatCurrency(product.sellingPrice, store.settings.currency)} <span>/ {product.unit}</span></strong>
                <span className="customer-product-stock">
                  {product.stock > 0 ? `${product.stock} available` : 'Out of stock'}
                </span>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => addToCart(product)}
                  disabled={product.stock < 1}
                >
                  <Plus size={16} /> Add to cart
                </button>
              </article>
            ))}
            {!products.length && <p className="table-empty">No products match your search.</p>}
          </div>
        </Card>

        <Card title={<><ShoppingCart size={20} /> Your cart ({cart.reduce((count, item) => count + item.quantity, 0)})</>}>
          {checkoutError && <div className="alert alert-error" role="alert">{checkoutError}</div>}
          {checkoutMessage && <div className="alert alert-success" role="status">{checkoutMessage}</div>}
          {!cart.length ? (
            <p className="text-muted text-center">Your cart is empty. Add products to place an order.</p>
          ) : (
            <>
              <div className="cart-items">
                {cart.map((item) => (
                  <div key={item.productId} className="cart-item">
                    <div className="cart-item-info">
                      <strong>{item.name}</strong>
                      <span>{formatCurrency(item.unitPrice, store.settings.currency)} each</span>
                    </div>
                    <div className="cart-item-controls">
                      <button type="button" aria-label={`Decrease ${item.name} quantity`} onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}><Minus size={14} /></button>
                      <span>{item.quantity}</span>
                      <button type="button" aria-label={`Increase ${item.name} quantity`} onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}><Plus size={14} /></button>
                      <button type="button" className="btn-icon danger" aria-label={`Remove ${item.name}`} onClick={() => updateCartQuantity(item.productId, 0)}><Trash2 size={14} /></button>
                    </div>
                    <span className="cart-item-total">{formatCurrency(item.unitPrice * item.quantity, store.settings.currency)}</span>
                  </div>
                ))}
              </div>
              <form className="customer-checkout" onSubmit={placeOrder}>
                <div className="cart-summary">
                  <div className="summary-row"><span>Subtotal</span><span>{formatCurrency(subtotal, store.settings.currency)}</span></div>
                  <div className="summary-row"><span>Tax ({store.settings.taxRate}%)</span><span>{formatCurrency(tax, store.settings.currency)}</span></div>
                  <div className="summary-row total"><span>Order total</span><span>{formatCurrency(total, store.settings.currency)}</span></div>
                </div>
                <div className="form-field">
                  <label htmlFor="customer-payment-method">Payment method</label>
                  <select id="customer-payment-method" className="form-select" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                    {PAYMENT_METHODS.map((method) => <option key={method} value={method}>{method}</option>)}
                  </select>
                </div>
                <p className="auth-note">This places one order for your whole cart. Payment is not processed online; the store will confirm payment before deducting stock.</p>
                <button className="btn btn-primary" type="submit"><ShoppingCart size={16} /> Place order</button>
              </form>
            </>
          )}
        </Card>

        <Card title="My purchase history">
          <DataTable
            columns={[
              { key: 'invoiceNumber', label: 'Invoice' },
              { key: 'saleDate', label: 'Date', render: (sale) => formatDate(sale.saleDate) },
              { key: 'total', label: 'Total', render: (sale) => formatCurrency(sale.total, store.settings.currency) },
              { key: 'status', label: 'Status', render: (sale) => sale.status === 'pending_payment' ? 'Awaiting payment confirmation' : sale.status },
            ]}
            data={purchases}
            emptyMessage="Your purchases will appear here."
          />
        </Card>

        <Card title="My profile">
          <form onSubmit={handleProfileSave}>
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            {message && <div className="alert alert-success" role="status">{message}</div>}
            <div className="form-row">
              <div className="form-field">
                <label htmlFor="profile-name">Full name</label>
                <input id="profile-name" className="form-input" value={profile.name} onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))} required />
              </div>
              <div className="form-field">
                <label htmlFor="profile-phone">Phone number</label>
                <input id="profile-phone" className="form-input" type="tel" value={profile.phone} onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))} required />
              </div>
            </div>
            <div className="form-row">
              <div className="form-field">
                <label htmlFor="profile-email">Email address</label>
                <input id="profile-email" className="form-input" type="email" value={profile.email} onChange={(event) => setProfile((current) => ({ ...current, email: event.target.value }))} />
              </div>
              <div className="form-field">
                <label htmlFor="profile-address">Address</label>
                <input id="profile-address" className="form-input" value={profile.address} onChange={(event) => setProfile((current) => ({ ...current, address: event.target.value }))} />
              </div>
            </div>
            <button className="btn btn-primary" type="submit"><Save size={16} /> Save profile</button>
          </form>
        </Card>
      </main>
    </div>
  );
};

export default CustomerPortal;
