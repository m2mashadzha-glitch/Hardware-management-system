import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';
import { seedData } from './data/seedData';
import { loadStore } from './utils/storage';

jest.mock('./lib/supabase', () => {
  const { seedData: mockSeedData } = jest.requireActual('./data/seedData');
  const catalog = mockSeedData.products.map((product) => ({
    id: product.id,
    sku: product.sku,
    name: product.name,
    category: product.category,
    subcategory: product.subcategory,
    brand: product.brand,
    unit: product.unit,
    selling_price: product.sellingPrice,
    tax_rate: product.taxRate,
    description: product.description,
    image: product.image,
    available: product.stock > 0,
  }));

  return {
    supabase: {
      from: () => ({
        select: () => {
          let orderCount = 0;
          const query = {
            order: () => {
              orderCount += 1;
              return orderCount === 1
                ? query
                : Promise.resolve({ data: catalog, error: null });
            },
          };
          return query;
        },
      }),
    },
  };
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

test('loads public products from Supabase before offering account access', async () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /browse our products/i })).toBeInTheDocument();
  expect(await screen.findByText(seedData.products[0].name)).toBeInTheDocument();
  expect(screen.getByText(seedData.products[1].name)).toBeInTheDocument();
  expect(screen.getByText(/R\s*19[,.]35/)).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText(/loading products/i)).not.toBeInTheDocument());
  expect(screen.queryByLabelText(/^username$/i)).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /create (customer account|an account)/i })).toBeInTheDocument();
});

test('keeps a public cart and requires account creation at checkout', async () => {
  render(<App />);
  await screen.findByText(seedData.products[0].name);

  fireEvent.click(screen.getAllByRole('button', { name: /add to cart/i })[0]);
  expect(screen.getByText(/your cart \(1\)/i)).toBeInTheDocument();

  fireEvent.click(screen.getAllByRole('button', { name: /checkout/i })[0]);
  expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  expect(screen.getByText(/sign in or create a customer account to complete checkout/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('link', { name: /create an account/i }));
  fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Checkout Customer' } });
  fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '+263 77 111 2222' } });
  fireEvent.change(screen.getByLabelText(/^username$/i), { target: { value: 'checkout.customer' } });
  fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'customer-pass-1' } });
  fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'customer-pass-1' } });
  fireEvent.click(screen.getByRole('button', { name: /create account/i }));

  expect(screen.getByText(/your cart \(1\)/i)).toBeInTheDocument();
});

test('migrates saved default dollar prices to rand without changing amounts', () => {
  localStorage.setItem('hardware_store_data', JSON.stringify({
    ...seedData,
    settings: { ...seedData.settings, currency: 'USD' },
  }));

  const store = loadStore();

  expect(store.settings.currency).toBe('ZAR');
  expect(store.products[0].sellingPrice).toBe(seedData.products[0].sellingPrice);
});

test('registers a customer account and opens the customer area', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('link', { name: /create (customer account|an account)/i }));
  fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Jamie Customer' } });
  fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'jamie@example.com' } });
  fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '+263 77 222 3333' } });
  fireEvent.change(screen.getByLabelText(/^username$/i), { target: { value: 'jamie.customer' } });
  fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'customer-pass-1' } });
  fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'customer-pass-1' } });
  fireEvent.click(screen.getByRole('button', { name: /create account/i }));

  expect(screen.getByRole('heading', { name: /welcome, jamie customer/i })).toBeInTheDocument();
  expect(screen.getByText(/products and prices/i)).toBeInTheDocument();

  const savedStore = JSON.parse(localStorage.getItem('hardware_store_data'));
  expect(savedStore.users.find((account) => account.username === 'jamie.customer').role).toBe('customer');
  expect(savedStore.customers.some((customer) => customer.name === 'Jamie Customer')).toBe(true);
});

test('resets a customer password using the phone number on file', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('link', { name: /create (customer account|an account)/i }));
  fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Jamie Customer' } });
  fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '+263 77 222 3333' } });
  fireEvent.change(screen.getByLabelText(/^username$/i), { target: { value: 'jamie.customer' } });
  fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'customer-pass-1' } });
  fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'customer-pass-1' } });
  fireEvent.click(screen.getByRole('button', { name: /create account/i }));
  fireEvent.click(screen.getByRole('button', { name: /sign out/i }));
  fireEvent.click(screen.getByRole('link', { name: /forgot password/i }));
  fireEvent.change(screen.getByLabelText(/^username$/i), { target: { value: 'jamie.customer' } });
  fireEvent.change(screen.getByLabelText(/phone number on your account/i), { target: { value: '263772223333' } });
  fireEvent.change(screen.getByLabelText(/new password/i), { target: { value: 'new-customer-pass' } });
  fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'new-customer-pass' } });
  fireEvent.click(screen.getByRole('button', { name: /reset password/i }));

  expect(screen.getByRole('status')).toHaveTextContent(/password has been reset/i);
  fireEvent.click(screen.getByRole('link', { name: /back to sign in/i }));
  fireEvent.change(screen.getByLabelText(/^username$/i), { target: { value: 'jamie.customer' } });
  fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'new-customer-pass' } });
  fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
  expect(screen.getByRole('heading', { name: /welcome, jamie customer/i })).toBeInTheDocument();
});

test('places one pending order for the customer cart and lets staff confirm payment', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('link', { name: /create (customer account|an account)/i }));
  fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Jamie Customer' } });
  fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: '+263 77 222 3333' } });
  fireEvent.change(screen.getByLabelText(/^username$/i), { target: { value: 'jamie.customer' } });
  fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'customer-pass-1' } });
  fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'customer-pass-1' } });
  fireEvent.click(screen.getByRole('button', { name: /create account/i }));

  fireEvent.click(screen.getAllByRole('button', { name: /add to cart/i })[0]);
  expect(screen.getByText(/your cart \(1\)/i)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/payment method/i), { target: { value: 'Card' } });
  fireEvent.click(screen.getByRole('button', { name: /place order/i }));

  expect(screen.getByRole('status')).toHaveTextContent(/order WEB-.* is placed/i);
  expect(screen.getByText(/awaiting payment confirmation/i)).toBeInTheDocument();
  let savedStore = JSON.parse(localStorage.getItem('hardware_store_data'));
  const onlineOrder = savedStore.sales.find((sale) => sale.orderSource === 'online');
  expect(onlineOrder).toMatchObject({ status: 'pending_payment', paymentMethod: 'Card', payments: [] });
  expect(savedStore.products[0].stock).toBe(seedData.products[0].stock);

  fireEvent.click(screen.getByRole('button', { name: /sign out/i }));
  fireEvent.change(screen.getByLabelText(/^username$/i), { target: { value: 'admin' } });
  fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'admin123' } });
  fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
  fireEvent.click(screen.getByRole('link', { name: /sales \/ pos/i }));
  fireEvent.click(screen.getByRole('button', { name: /sales history/i }));
  fireEvent.click(screen.getByRole('button', { name: /confirm payment/i }));

  savedStore = JSON.parse(localStorage.getItem('hardware_store_data'));
  expect(savedStore.sales.find((sale) => sale.id === onlineOrder.id)).toMatchObject({
    status: 'completed',
    payments: [{ method: 'Card', amount: onlineOrder.total }],
  });
  expect(savedStore.products[0].stock).toBe(seedData.products[0].stock - 1);
});
