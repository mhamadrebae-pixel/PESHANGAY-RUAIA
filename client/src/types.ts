export interface User {
  id: number;
  name: string;
  username: string;
  role: 'admin' | 'cashier';
  phone?: string;
  is_active?: number;
}

export interface Category {
  id: number;
  name_ku: string;
  name_en?: string;
  type: 'phone' | 'accessory';
  icon?: string;
}

export interface Product {
  id: number;
  barcode?: string;
  name: string;
  category_id?: number;
  category_name?: string;
  brand?: string;
  model?: string;
  type: 'phone' | 'accessory';
  cost_price_usd: number;
  sell_price_usd: number;
  cost_price_iqd: number;
  sell_price_iqd: number;
  stock_quantity: number;
  min_stock_alert: number;
  notes?: string;
  image_url?: string;
  created_at?: string;
}

export interface PhoneItem {
  id: number;
  product_id: number;
  product_name?: string;
  imei_1: string;
  imei_2?: string;
  serial_number?: string;
  color?: string;
  storage?: string;
  condition: 'new' | 'used';
  battery_health?: number;
  status: 'in_stock' | 'sold_cash' | 'sold_installment' | 'sold_debt' | 'returned';
  cost_price_usd: number;
  sell_price_usd: number;
  notes?: string;
}

export interface Customer {
  id: number;
  full_name: string;
  phone: string;
  alternate_phone?: string;
  national_id?: string;
  address?: string;
  guarantor_name?: string;
  guarantor_phone?: string;
  guarantor_national_id?: string;
  guarantor_address?: string;
  notes?: string;
  total_debt?: number;
  active_installments_count?: number;
  created_at?: string;
}

export interface CartItem {
  product_id: number;
  phone_item_id?: number;
  item_name: string;
  brand?: string;
  imei?: string;
  quantity: number;
  unit_price: number;
  unit_cost: number;
  type: 'phone' | 'accessory';
}

export interface Sale {
  id: number;
  invoice_no: string;
  customer_id?: number;
  customer_name?: string;
  customer_phone?: string;
  sale_type: 'cash' | 'debt' | 'installment';
  currency: 'USD' | 'IQD';
  exchange_rate: number;
  subtotal: number;
  discount: number;
  final_total: number;
  paid_amount: number;
  remaining_amount: number;
  status: 'completed' | 'debt_active' | 'installment_active' | 'cancelled';
  cashier_id?: number;
  cashier_name?: string;
  notes?: string;
  created_at: string;
}

export interface Installment {
  id: number;
  sale_id: number;
  customer_id: number;
  customer_name: string;
  customer_phone: string;
  customer_address?: string;
  guarantor_name?: string;
  guarantor_phone?: string;
  product_name?: string;
  imei_1?: string;
  cash_price: number;
  installment_price: number;
  profit_amount: number;
  down_payment: number;
  remaining_balance: number;
  months_count: number;
  monthly_payment: number;
  start_date: string;
  due_day_of_month: number;
  status: 'active' | 'completed' | 'overdue' | 'cancelled';
  next_due_date?: string;
  overdue_count?: number;
  notes?: string;
  created_at: string;
}

export interface InstallmentPayment {
  id: number;
  installment_id: number;
  installment_number: number;
  due_date: string;
  amount: number;
  paid_date?: string;
  amount_paid?: number;
  status: 'pending' | 'paid' | 'late' | 'partially_paid';
  cashier_id?: number;
  cashier_name?: string;
  notes?: string;
}

export interface Debt {
  id: number;
  sale_id: number;
  invoice_no: string;
  customer_id: number;
  customer_name: string;
  customer_phone: string;
  total_debt: number;
  paid_amount: number;
  remaining_amount: number;
  due_date?: string;
  status: 'active' | 'completed' | 'overdue';
  notes?: string;
  created_at: string;
}

export interface Expense {
  id: number;
  title: string;
  category: 'rent' | 'salary' | 'utilities' | 'hospitality' | 'equipment' | 'other';
  amount_usd: number;
  amount_iqd: number;
  expense_date: string;
  cashier_name?: string;
  notes?: string;
}

export interface AuditLog {
  id: number;
  user_id?: number;
  user_name: string;
  action: string;
  module: string;
  record_id?: string;
  description: string;
  old_values?: string;
  new_values?: string;
  ip_address?: string;
  created_at: string;
}

export interface Settings {
  shop_name: string;
  shop_phone_1: string;
  shop_phone_2: string;
  shop_address: string;
  exchange_rate: string;
  receipt_footer_note: string;
  installment_terms: string;
  [key: string]: string;
}

export interface Supplier {
  id: number;
  company_name: string;
  contact_person?: string;
  phone?: string;
  address?: string;
  balance_debt_usd: number;
  balance_debt_iqd: number;
  notes?: string;
  created_at?: string;
}

export interface Purchase {
  id: number;
  invoice_no?: string;
  supplier_id?: number;
  supplier_name?: string;
  total_cost: number;
  paid_cost: number;
  remaining_debt: number;
  currency: 'USD' | 'IQD';
  purchase_date: string;
  cashier_name?: string;
  items_count?: number;
  notes?: string;
}

export type TabType = 
  | 'dashboard' 
  | 'pos' 
  | 'sales'
  | 'inventory' 
  | 'installments' 
  | 'debts' 
  | 'customers' 
  | 'suppliers'
  | 'expenses' 
  | 'audit' 
  | 'settings';

export interface TabItem {
  id: string;
  type: TabType;
  title: string;
  closable: boolean;
  data?: any; // e.g. for viewing specific invoice or customer
}
