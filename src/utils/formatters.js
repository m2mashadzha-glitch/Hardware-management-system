export const formatCurrency = (amount, currency = 'USD') => {
  const value = Number(amount) || 0;
  const locale = currency === 'ZAR' ? 'en-ZA' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(value);
};

export const formatDate = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const generateId = (prefix = 'id') =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export const generateSKU = (category, index) => {
  const code = category.slice(0, 3).toUpperCase();
  return `${code}-${String(index).padStart(4, '0')}`;
};

export const generateBarcode = () =>
  String(Math.floor(100000000000 + Math.random() * 900000000000));
