const BASE_URL = '/api';

export function getToken(): string | null {
  return localStorage.getItem('ruya_pos_token');
}

export function setToken(token: string) {
  localStorage.setItem('ruya_pos_token', token);
}

export function removeToken() {
  localStorage.removeItem('ruya_pos_token');
}

function buildQuery(params?: Record<string, any>): string {
  if (!params) return '';
  const cleaned: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      cleaned[k] = String(v);
    }
  }
  const qs = new URLSearchParams(cleaned).toString();
  return qs ? `?${qs}` : '';
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'هەڵەیەک لە پەیوەندی بە سێرڤەر ڕوویدا.');
  }

  return data;
}

export const api = {
  // Auth
  login: (credentials: any) => request<any>('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  getMe: () => request<any>('/auth/me'),
  getUsers: () => request<any>('/auth/users'),
  createUser: (userData: any) => request<any>('/auth/users', { method: 'POST', body: JSON.stringify(userData) }),
  updateUser: (id: number, data: any) => request<any>(`/auth/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  changePassword: (data: { current_password: string; new_password: string }) =>
    request<any>('/auth/change-password', { method: 'POST', body: JSON.stringify(data) }),

  // Products & Inventory
  getCategories: () => request<any>('/products/categories'),
  createCategory: (data: any) => request<any>('/products/categories', { method: 'POST', body: JSON.stringify(data) }),
  getProducts: (params?: Record<string, any>) => request<any>(`/products${buildQuery(params)}`),
  getProduct: (id: number) => request<any>(`/products/${id}`),
  createProduct: (data: any) => request<any>('/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id: number, data: any) => request<any>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProduct: (id: number) => request<any>(`/products/${id}`, { method: 'DELETE' }),
  addPhoneItem: (productId: number, data: any) => request<any>(`/products/${productId}/phones`, { method: 'POST', body: JSON.stringify(data) }),
  deletePhoneItem: (phoneId: number) => request<any>(`/products/phones/${phoneId}`, { method: 'DELETE' }),
  scanCode: (code: string) => request<any>(`/products/scan/${encodeURIComponent(code)}`),

  // Customers
  getCustomers: (params?: Record<string, any>) => request<any>(`/customers${buildQuery(params)}`),
  getCustomer: (id: number) => request<any>(`/customers/${id}`),
  createCustomer: (data: any) => request<any>('/customers', { method: 'POST', body: JSON.stringify(data) }),
  updateCustomer: (id: number, data: any) => request<any>(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Suppliers & Purchases
  getSuppliers: () => request<any>('/suppliers'),
  createSupplier: (data: any) => request<any>('/suppliers', { method: 'POST', body: JSON.stringify(data) }),
  updateSupplier: (id: number, data: any) => request<any>(`/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  paySupplier: (id: number, data: any) => request<any>(`/suppliers/${id}/pay`, { method: 'POST', body: JSON.stringify(data) }),
  getPurchases: () => request<any>('/suppliers/purchases'),
  createPurchase: (data: any) => request<any>('/suppliers/purchases', { method: 'POST', body: JSON.stringify(data) }),

  // Sales
  createSale: (data: any) => request<any>('/sales', { method: 'POST', body: JSON.stringify(data) }),
  getSales: (params?: Record<string, any>) => request<any>(`/sales${buildQuery(params)}`),
  getSale: (id: number) => request<any>(`/sales/${id}`),
  cancelSale: (id: number, reason?: string) =>
    request<any>(`/sales/${id}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }),

  // Installments
  getInstallments: (params?: Record<string, any>) => request<any>(`/installments${buildQuery(params)}`),
  getInstallment: (id: number) => request<any>(`/installments/${id}`),
  payInstallmentPayment: (paymentId: number, data: any) =>
    request<any>(`/installments/payments/${paymentId}/pay`, { method: 'POST', body: JSON.stringify(data) }),
  rescheduleInstallmentPayment: (paymentId: number, due_date: string) =>
    request<any>(`/installments/payments/${paymentId}/due-date`, { method: 'PATCH', body: JSON.stringify({ due_date }) }),
  getInstallmentAlerts: () => request<any>('/installments/alerts'),

  // Debts
  getDebts: (params?: Record<string, any>) => request<any>(`/debts${buildQuery(params)}`),
  payDebt: (id: number, data: any) => request<any>(`/debts/${id}/pay`, { method: 'POST', body: JSON.stringify(data) }),
  getDebtPayments: (id: number) => request<any>(`/debts/${id}/payments`),
  updateDebtDueDate: (id: number, due_date: string | null) =>
    request<any>(`/debts/${id}/due-date`, { method: 'PATCH', body: JSON.stringify({ due_date }) }),

  // Expenses
  getExpenses: (params?: Record<string, any>) => request<any>(`/expenses${buildQuery(params)}`),
  createExpense: (data: any) => request<any>('/expenses', { method: 'POST', body: JSON.stringify(data) }),
  deleteExpense: (id: number) => request<any>(`/expenses/${id}`, { method: 'DELETE' }),

  // Dashboard
  getDashboardStats: () => request<any>('/dashboard/stats'),

  // Audit Logs
  getAuditLogs: (params?: Record<string, any>) => request<any>(`/audit-logs${buildQuery(params)}`),

  // Settings & Backup & Cloud Sync
  getSettings: () => request<any>('/settings'),
  updateSettings: (data: any) => request<any>('/settings', { method: 'PUT', body: JSON.stringify(data) }),
  getCloudStatus: () => request<any>('/settings/cloud-status'),
  triggerCloudSync: () => request<any>('/settings/cloud-sync', { method: 'POST' }),
  createLocalBackup: () => request<any>('/settings/backup-local', { method: 'POST' }),
  downloadBackup: async () => {
    const token = getToken();
    const res = await fetch(`${BASE_URL}/settings/backup-download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('هەڵە لە دابەزاندنی باکئەپ.');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const stamp = new Date().toISOString().slice(0, 10);
    a.download = `ruya-mobile-backup-${stamp}.db`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};
