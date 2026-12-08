import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { ROLES } from '../utils/constants';
import { generateId } from '../utils/formatters';

const normalizePhone = (phone) => phone.replace(/\D/g, '');

const Login = () => {
  const [form, setForm] = useState({
    name: '',
    username: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const { login, user } = useAuth();
  const { store, update, logActivity } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const isSignup = location.pathname === '/signup';
  const isForgotPassword = location.pathname === '/forgot-password';

  useEffect(() => {
    if (user) navigate(user.role === ROLES.CUSTOMER ? '/customer' : '/dashboard', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    setError('');
    setMessage('');
  }, [location.pathname]);

  const set = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    const username = form.username.trim().toLowerCase();
    const phone = normalizePhone(form.phone);

    if (isSignup) {
      if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
        setError('Choose a username with 3–30 letters, numbers, dots, underscores, or hyphens.');
        return;
      }
      if (phone.length < 7 || phone.length > 15) {
        setError('Enter a valid phone number between 7 and 15 digits.');
        return;
      }
      if (form.password.length < 8) {
        setError('Your password must be at least 8 characters.');
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError('The passwords do not match.');
        return;
      }
      if (store.users.some((account) => account.username.toLowerCase() === username)) {
        setError('That username is already taken.');
        return;
      }
      if (store.customers.some((customer) => normalizePhone(customer.phone || '') === phone)) {
        setError('That phone number is already linked to a customer account.');
        return;
      }
      if (form.email.trim() && store.customers.some(
        (customer) => customer.email?.toLowerCase() === form.email.trim().toLowerCase()
      )) {
        setError('That email address is already linked to a customer account.');
        return;
      }

      const customerId = generateId('cus');
      const account = {
        id: generateId('usr'),
        username,
        password: form.password,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        role: ROLES.CUSTOMER,
        customerId,
        isActive: true,
        lastLogin: null,
      };
      const customer = {
        id: customerId,
        customerId: `CUST-${String(store.customers.length + 1).padStart(4, '0')}`,
        userId: account.id,
        name: account.name,
        phone: account.phone,
        email: account.email,
        address: '',
        loyaltyPoints: 0,
        creditLimit: 0,
        balance: 0,
        isActive: true,
      };

      update((previous) => ({
        ...previous,
        users: [...previous.users, account],
        customers: [...previous.customers, customer],
      }));
      login(username, form.password, [...store.users, account], logActivity);
      navigate('/customer', { replace: true });
      return;
    }

    if (isForgotPassword) {
      if (form.password.length < 8) {
        setError('Your new password must be at least 8 characters.');
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError('The passwords do not match.');
        return;
      }
      const account = store.users.find(
        (candidate) => candidate.username.toLowerCase() === username
          && candidate.role === ROLES.CUSTOMER
          && normalizePhone(candidate.phone || '') === phone
          && phone.length > 0
      );
      if (!account) {
        setError('We could not match that username and phone number to a customer account.');
        return;
      }
      update((previous) => ({
        ...previous,
        users: previous.users.map((candidate) => (
          candidate.id === account.id ? { ...candidate, password: form.password } : candidate
        )),
      }));
      setForm((current) => ({ ...current, password: '', confirmPassword: '' }));
      setMessage('Your password has been reset. You can now sign in.');
      return;
    }

    const result = login(username, form.password, store.users, logActivity);
    if (result.success) {
      navigate(result.user.role === ROLES.CUSTOMER ? '/customer' : '/dashboard', { replace: true });
    } else {
      setError(result.error);
    }
  };

  const passwordField = (label, field, autoComplete) => (
    <div className="form-field">
      <label htmlFor={field}>{label}</label>
      <div className="password-input">
        <input
          id={field}
          type={showPassword ? 'text' : 'password'}
          value={form[field]}
          onChange={(event) => set(field, event.target.value)}
          autoComplete={autoComplete}
          minLength={8}
          required
        />
        {field === 'password' && (
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-brand">
          <Wrench size={48} />
          <h1>Saviour Hardware</h1>
          <p>Store Management System</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <h2>{isSignup ? 'Create Customer Account' : isForgotPassword ? 'Reset Password' : 'Sign In'}</h2>

          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {message && <div className="alert alert-success" role="status">{message}</div>}
          {location.state?.fromCheckout && <p className="auth-note">Sign in or create a customer account to complete checkout. Your cart is saved.</p>}

          {isSignup && (
            <>
              <div className="form-field">
                <label htmlFor="name">Full name</label>
                <input id="name" value={form.name} onChange={(event) => set('name', event.target.value)} autoComplete="name" required />
              </div>
              <div className="form-field">
                <label htmlFor="email">Email address</label>
                <input id="email" type="email" value={form.email} onChange={(event) => set('email', event.target.value)} autoComplete="email" />
              </div>
              <div className="form-field">
                <label htmlFor="phone">Phone number</label>
                <input id="phone" type="tel" value={form.phone} onChange={(event) => set('phone', event.target.value)} autoComplete="tel" required />
              </div>
            </>
          )}

          <div className="form-field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              value={form.username}
              onChange={(event) => set('username', event.target.value)}
              autoComplete="username"
              required
            />
          </div>

          {isForgotPassword && (
            <div className="form-field">
              <label htmlFor="phone">Phone number on your account</label>
              <input id="phone" type="tel" value={form.phone} onChange={(event) => set('phone', event.target.value)} autoComplete="tel" required />
            </div>
          )}

          {passwordField(isForgotPassword ? 'New password' : 'Password', 'password', isSignup ? 'new-password' : 'current-password')}
          {(isSignup || isForgotPassword) && passwordField('Confirm password', 'confirmPassword', 'new-password')}

          {isForgotPassword && (
            <p className="auth-note">We check the phone number saved on your account. No SMS is sent. Staff accounts must contact an administrator.</p>
          )}

          <button type="submit" className="btn btn-primary btn-block">
            {isSignup ? 'Create Account' : isForgotPassword ? 'Reset Password' : 'Sign In'}
          </button>
        </form>

        <div className="auth-links">
          {isSignup ? (
            <span>Already have an account? <Link to="/login">Sign in</Link></span>
          ) : isForgotPassword ? (
            <Link to="/login">Back to sign in</Link>
          ) : (
            <>
              <Link to="/forgot-password">Forgot password?</Link>
              <span>New customer? <Link to="/signup">Create an account</Link></span>
            </>
          )}
        </div>
        {isSignup && <p className="auth-note">Customer accounts can browse products, update their profile, and view their own purchase history.</p>}
      </div>
    </div>
  );
};

export default Login;
