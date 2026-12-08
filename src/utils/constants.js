export const ROLES = {
  ADMINISTRATOR: 'administrator',
  MANAGER: 'manager',
  CASHIER: 'cashier',
  STOREKEEPER: 'storekeeper',
  CUSTOMER: 'customer',
};

export const ROLE_LABELS = {
  [ROLES.ADMINISTRATOR]: 'Administrator',
  [ROLES.MANAGER]: 'Manager',
  [ROLES.CASHIER]: 'Cashier',
  [ROLES.STOREKEEPER]: 'Storekeeper',
  [ROLES.CUSTOMER]: 'Customer',
};

export const PERMISSIONS = {
  dashboard: 'dashboard',
  users: 'users',
  products: 'products',
  inventory: 'inventory',
  suppliers: 'suppliers',
  purchases: 'purchases',
  sales: 'sales',
  customers: 'customers',
  employees: 'employees',
  branches: 'branches',
  financial: 'financial',
  reports: 'reports',
  notifications: 'notifications',
  barcode: 'barcode',
  returns: 'returns',
  pricing: 'pricing',
  delivery: 'delivery',
  credit: 'credit',
  documents: 'documents',
  settings: 'settings',
};

export const ROLE_PERMISSIONS = {
  [ROLES.ADMINISTRATOR]: Object.values(PERMISSIONS),
  [ROLES.MANAGER]: Object.values(PERMISSIONS).filter((p) => p !== PERMISSIONS.users),
  [ROLES.CASHIER]: [
    PERMISSIONS.dashboard,
    PERMISSIONS.sales,
    PERMISSIONS.customers,
    PERMISSIONS.returns,
    PERMISSIONS.credit,
    PERMISSIONS.documents,
    PERMISSIONS.notifications,
  ],
  [ROLES.STOREKEEPER]: [
    PERMISSIONS.dashboard,
    PERMISSIONS.products,
    PERMISSIONS.inventory,
    PERMISSIONS.suppliers,
    PERMISSIONS.purchases,
    PERMISSIONS.barcode,
    PERMISSIONS.returns,
    PERMISSIONS.notifications,
  ],
  [ROLES.CUSTOMER]: [],
};

export const CATEGORIES = [
  'Plumbing',
  'Electrical',
  'Paint',
  'Cement',
  'Roofing',
  'Gardening',
  'Safety Equipment',
  'Fasteners',
  'Tools',
  'Building Materials',
];

export const SUBCATEGORIES = {
  Plumbing: ['Pipes', 'Fittings', 'Valves', 'Taps', 'Pumps'],
  Electrical: ['Cables', 'Switches', 'Sockets', 'Lighting', 'Breakers'],
  Paint: ['Interior', 'Exterior', 'Primers', 'Brushes', 'Rollers'],
  Cement: ['Portland', 'Rapid Set', 'Mortar', 'Admixtures'],
  Roofing: ['Sheets', 'Tiles', 'Gutters', 'Insulation', 'Sealants'],
  Gardening: ['Hoses', 'Sprayers', 'Seeds', 'Fertilizers', 'Tools'],
  'Safety Equipment': ['Helmets', 'Gloves', 'Goggles', 'Vests', 'Boots'],
  Fasteners: ['Screws', 'Nails', 'Bolts', 'Nuts', 'Anchors'],
  Tools: ['Hand Tools', 'Power Tools', 'Measuring', 'Cutting', 'Storage'],
  'Building Materials': ['Timber', 'Blocks', 'Steel', 'Aggregates', 'Boards'],
};

export const PAYMENT_METHODS = ['Cash', 'Card', 'EFT', 'Mobile Money'];

export const UNITS = ['Each', 'Box', 'Bag', 'Meter', 'Liter', 'Kg', 'Roll', 'Pack', 'Set'];

export const STORAGE_KEY = 'hardware_store_data';
