-- ==========================================================
-- سیستەمی دوکانی مۆبایلی «روئیا» (Ru'ya Mobile POS)
-- بنکەدراوەی ستاندارد بە هەموو مەرج و پەیوەندییەکان
-- ==========================================================

PRAGMA foreign_keys = ON;

-- ١. بەکارهێنەران و کارمەندان (Users)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'cashier')),
    phone TEXT,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- ٢. پۆلێنکردنی کاڵاکان (Categories)
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name_ku TEXT NOT NULL,
    name_en TEXT,
    type TEXT NOT NULL CHECK(type IN ('phone', 'accessory')),
    icon TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- ٣. بەرهەم و کاڵاکانی کۆگا (Products)
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    barcode TEXT UNIQUE,
    name TEXT NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    brand TEXT,
    model TEXT,
    type TEXT NOT NULL CHECK(type IN ('phone', 'accessory')),
    cost_price_usd REAL DEFAULT 0,
    sell_price_usd REAL DEFAULT 0,
    cost_price_iqd REAL DEFAULT 0,
    sell_price_iqd REAL DEFAULT 0,
    stock_quantity INTEGER DEFAULT 0,
    min_stock_alert INTEGER DEFAULT 3,
    notes TEXT,
    image_url TEXT,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- ٤. مۆبایل و تابلێتەکان بەپێی IMEI و باری ئامێر (Phone Items)
CREATE TABLE IF NOT EXISTS phone_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    imei_1 TEXT UNIQUE NOT NULL,
    imei_2 TEXT,
    serial_number TEXT,
    color TEXT,
    storage TEXT,
    condition TEXT NOT NULL CHECK(condition IN ('new', 'used')),
    battery_health INTEGER,
    status TEXT NOT NULL CHECK(status IN ('in_stock', 'sold_cash', 'sold_installment', 'sold_debt', 'returned')) DEFAULT 'in_stock',
    cost_price_usd REAL NOT NULL,
    sell_price_usd REAL NOT NULL,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- ٥. کڕیاران و کەفیلەکانی قیست (Customers & Guarantors)
CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    alternate_phone TEXT,
    national_id TEXT,
    address TEXT,
    guarantor_name TEXT,
    guarantor_phone TEXT,
    guarantor_national_id TEXT,
    guarantor_address TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- ٦. دابینکەران و کۆمپانیاکانی کەلوپەل (Suppliers)
CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name TEXT NOT NULL,
    contact_person TEXT,
    phone TEXT,
    address TEXT,
    balance_debt_usd REAL DEFAULT 0,
    balance_debt_iqd REAL DEFAULT 0,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- ٧. فرۆشتنەکان و پسوولە (Sales / Invoices)
CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_no TEXT UNIQUE NOT NULL,
    customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
    sale_type TEXT NOT NULL CHECK(sale_type IN ('cash', 'debt', 'installment')),
    currency TEXT NOT NULL CHECK(currency IN ('USD', 'IQD')) DEFAULT 'USD',
    exchange_rate REAL NOT NULL,
    subtotal REAL NOT NULL,
    discount REAL DEFAULT 0,
    final_total REAL NOT NULL,
    paid_amount REAL NOT NULL,
    remaining_amount REAL DEFAULT 0,
    status TEXT NOT NULL CHECK(status IN ('completed', 'debt_active', 'installment_active', 'cancelled')) DEFAULT 'completed',
    cashier_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- ٨. کاڵاکانی ناو هەر پسوولەیەک (Sale Items)
CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id),
    phone_item_id INTEGER REFERENCES phone_items(id),
    item_name TEXT NOT NULL,
    imei TEXT,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL,
    unit_cost REAL NOT NULL
);

-- ٩. گرێبەست و ڕێکخستنی قیستەکان (Installments)
CREATE TABLE IF NOT EXISTS installments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER UNIQUE NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    phone_item_id INTEGER REFERENCES phone_items(id),
    cash_price REAL NOT NULL,
    installment_price REAL NOT NULL,
    profit_amount REAL NOT NULL,
    down_payment REAL NOT NULL,
    remaining_balance REAL NOT NULL,
    months_count INTEGER NOT NULL,
    monthly_payment REAL NOT NULL,
    start_date TEXT NOT NULL,
    due_day_of_month INTEGER NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('active', 'completed', 'overdue', 'cancelled')) DEFAULT 'active',
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- ١٠. خشتەی قیستی مانگانە و پارەدانەکان (Installment Monthly Schedule)
CREATE TABLE IF NOT EXISTS installment_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    installment_id INTEGER NOT NULL REFERENCES installments(id) ON DELETE CASCADE,
    installment_number INTEGER NOT NULL,
    due_date TEXT NOT NULL,
    amount REAL NOT NULL,
    paid_date TEXT,
    amount_paid REAL DEFAULT 0,
    status TEXT NOT NULL CHECK(status IN ('pending', 'paid', 'late', 'partially_paid')) DEFAULT 'pending',
    cashier_id INTEGER REFERENCES users(id),
    notes TEXT
);

-- ١١. قەرزە ئاساییەکان (Debts)
CREATE TABLE IF NOT EXISTS debts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER UNIQUE NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    total_debt REAL NOT NULL,
    paid_amount REAL DEFAULT 0,
    remaining_amount REAL NOT NULL,
    due_date TEXT,
    status TEXT NOT NULL CHECK(status IN ('active', 'completed', 'overdue')) DEFAULT 'active',
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- ١٢. پارەدانەکانی قەرز (Debt Payments)
CREATE TABLE IF NOT EXISTS debt_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    debt_id INTEGER NOT NULL REFERENCES debts(id) ON DELETE CASCADE,
    amount REAL NOT NULL,
    currency TEXT NOT NULL CHECK(currency IN ('USD', 'IQD')),
    payment_date TEXT DEFAULT (datetime('now', 'localtime')),
    cashier_id INTEGER REFERENCES users(id),
    notes TEXT
);

-- ١٣. کڕین لە کۆمپانیا و دابینکەران (Purchases)
CREATE TABLE IF NOT EXISTS purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_no TEXT,
    supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
    total_cost REAL NOT NULL,
    paid_cost REAL NOT NULL,
    remaining_debt REAL DEFAULT 0,
    currency TEXT NOT NULL CHECK(currency IN ('USD', 'IQD')) DEFAULT 'USD',
    purchase_date TEXT DEFAULT (datetime('now', 'localtime')),
    cashier_id INTEGER REFERENCES users(id),
    notes TEXT
);

-- ١٤. کاڵاکانی پسوولەی کڕین (Purchase Items)
CREATE TABLE IF NOT EXISTS purchase_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_id INTEGER NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL,
    unit_cost REAL NOT NULL,
    total_cost REAL NOT NULL
);

-- ١٥. خەرجییەکانی دوکان (Expenses)
CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('rent', 'salary', 'utilities', 'hospitality', 'equipment', 'other')),
    amount_usd REAL DEFAULT 0,
    amount_iqd REAL DEFAULT 0,
    expense_date TEXT DEFAULT (datetime('now', 'localtime')),
    cashier_id INTEGER REFERENCES users(id),
    notes TEXT
);

-- ١٦. سیستەمی ئەرشیفی ورد (Audit Trail & Activity Log)
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    user_name TEXT NOT NULL,
    action TEXT NOT NULL,
    module TEXT NOT NULL,
    record_id TEXT,
    description TEXT NOT NULL,
    old_values TEXT,
    new_values TEXT,
    ip_address TEXT,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- ١٧. ڕێکخستنە گشتییەکان (Settings)
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    description TEXT,
    updated_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- ==========================================================
-- دانانی پێڕستەکان بۆ خێرایی باڵا (Indexes)
-- ==========================================================
CREATE INDEX IF NOT EXISTS idx_phone_items_imei ON phone_items(imei_1);
CREATE INDEX IF NOT EXISTS idx_phone_items_status ON phone_items(status);
CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_sales_invoice ON sales(invoice_no);
CREATE INDEX IF NOT EXISTS idx_sales_customer ON sales(customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(created_at);
CREATE INDEX IF NOT EXISTS idx_installments_status ON installments(status);
CREATE INDEX IF NOT EXISTS idx_installment_payments_due ON installment_payments(due_date, status);
CREATE INDEX IF NOT EXISTS idx_debts_customer ON debts(customer_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_module ON audit_logs(module);
CREATE INDEX IF NOT EXISTS idx_audit_logs_date ON audit_logs(created_at);
