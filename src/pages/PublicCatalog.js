import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Search, ShoppingCart, Trash2, Wrench } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import { Card } from '../components/common/Card';
import { SearchBar } from '../components/common/Table';
import { formatCurrency } from '../utils/formatters';
import { supabase } from '../lib/supabase';

const normalizeStoreProducts = (items = []) =>
  items.map((product) => ({
    id: product.id,
    sku: product.sku,
    name: product.name,
    category: product.category,
    subcategory: product.subcategory,
    brand: product.brand,
    unit: product.unit,
    stock: product.stock ?? 0,
    sellingPrice: product.sellingPrice ?? product.selling_price ?? 0,
    taxRate: product.taxRate ?? product.tax_rate ?? 0,
    description: product.description || 'Quality hardware and building supplies.',
    image: product.image || '',
    available: product.stock > 0,
  }));

const PublicCatalog = () => {
  const { store, logActivity } = useStore();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const localProducts = useMemo(() => normalizeStoreProducts(store?.products || []), [store?.products]);
  const [products, setProducts] = useState(localProducts);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('pending_public_cart') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('catalog')
          .select('id, sku, name, category, subcategory, brand, unit, selling_price, tax_rate, description, image, available')
          .order('category')
          .order('name');

        if (!active) return;

        if (error || !data || !data.length) {
          setProducts(localProducts);
          setLoadError('');
          return;
        }

        const mappedProducts = data.map((product) => ({
          ...product,
          stock: product.available ? 999 : 0,
          sellingPrice: product.selling_price ?? product.sellingPrice ?? 0,
          taxRate: product.tax_rate ?? product.taxRate ?? 0,
          description: product.description || 'Quality hardware and building supplies.',
          available: product.available ?? true,
        }));

        setProducts(mappedProducts);
        setLoadError('');
      } catch (err) {
        if (!active) return;
        setProducts(localProducts);
        setLoadError('');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProducts();
    return () => { active = false; };
  }, [localProducts]);

  useEffect(() => {
    sessionStorage.setItem('pending_public_cart', JSON.stringify(cart));
  }, [cart]);

  const filteredProducts = products.filter((product) => (
    !search || [product.name, product.sku, product.category, product.brand]
      .some((value) => value?.toLowerCase().includes(search.toLowerCase()))
  ));

  const addToCart = (product) => {
    setCart((current) => {
      const existing = current.find((item) => item.productId === product.id);
      if (existing) {
        return current.map((item) => item.productId === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item);
      }
      return [...current, {
        productId: product.id,
        name: product.name,
        unitPrice: product.sellingPrice,
        quantity: 1,
        discount: 0,
      }];
    });
  };

  const updateCartQuantity = (productId, quantity) => {
    if (quantity < 1) {
      setCart((current) => current.filter((item) => item.productId !== productId));
      return;
    }
    setCart((current) => current.map((item) => (
      item.productId === productId ? { ...item, quantity } : item
    )));
  };

  const handleCheckout = () => {
    if (!cart.length) return;
    if (user?.role === ROLES.CUSTOMER) {
      navigate('/customer');
    } else if (user) {
      logout(logActivity);
      navigate('/login', { state: { fromCheckout: true } });
    } else {
      navigate('/login', { state: { fromCheckout: true } });
    }
  };

  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return (
    <div className="customer-portal">
      <header className="customer-portal-header">
        <Link className="customer-portal-brand catalog-brand-link" to="/" aria-label={`${store.settings.storeName} home`}>
          <Wrench size={28} />
          <div>
            <strong>{store.settings.storeName}</strong>
            <span>{store.settings.tagline}</span>
          </div>
        </Link>
        <nav className="catalog-account-links" aria-label="Account">
          <button className="btn btn-secondary" type="button" onClick={handleCheckout} disabled={!cart.length}>
            <ShoppingCart size={16} /> Cart ({cartCount})
          </button>
          <Link className="btn btn-secondary" to="/login">Sign in</Link>
          <Link className="btn btn-primary" to="/signup">Create customer account</Link>
        </nav>
      </header>

      <main className="customer-portal-content">
        <div className="customer-welcome">
          <h1>Browse our products</h1>
          <p>Explore our hardware and building supplies and see prices before creating an account.</p>
        </div>

        <Card title={`Products (${filteredProducts.length})`}>
          <div className="customer-product-search">
            <Search size={18} />
            <SearchBar value={search} onChange={setSearch} placeholder="Search products..." />
          </div>
          {loadError && <div className="alert alert-error" role="alert">{loadError}</div>}
          {loading && <p className="text-muted">Loading products…</p>}
          <div className="customer-product-grid">
            {!loading && !loadError && filteredProducts.map((product) => (
              <article className="customer-product-card" key={product.id}>
                <span className="customer-product-category">{product.category}</span>
                <h3>{product.name}</h3>
                <p>{product.description || product.brand || 'Quality hardware and building supplies.'}</p>
                <strong>{formatCurrency(product.sellingPrice, store.settings.currency)} <span>/ {product.unit}</span></strong>
                <span className="customer-product-stock">
                  {product.available ? 'Available' : 'Out of stock'}
                </span>
                <button
                  className="btn btn-primary btn-sm"
                  type="button"
                  onClick={() => addToCart(product)}
                  disabled={!product.available}
                >
                  <Plus size={16} /> Add to cart
                </button>
              </article>
            ))}
            {!loading && !loadError && !filteredProducts.length && (
              <p className="table-empty">No products are currently available.</p>
            )}
          </div>
        </Card>

        <Card title={<><ShoppingCart size={20} /> Your cart ({cartCount})</>}>
          {!cart.length ? (
            <p className="text-muted text-center">Your cart is empty. Select products to add them here.</p>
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
              <div className="cart-summary">
                <div className="summary-row total"><span>Cart subtotal</span><span>{formatCurrency(subtotal, store.settings.currency)}</span></div>
              </div>
              <button className="btn btn-primary" type="button" onClick={handleCheckout}>
                <ShoppingCart size={16} /> Checkout
              </button>
            </>
          )}
        </Card>
      </main>
    </div>
  );
};

export default PublicCatalog;
