export interface ShopInfo {
  shop_name: string;
  shop_phone_1: string;
  shop_phone_2: string;
  shop_whatsapp: string;
  shop_address: string;
  shop_location_url?: string;
  exchange_rate: string;
  shop_tagline: string;
}

export interface ShopCategory {
  id: number;
  name_ku: string;
  name_en?: string;
  type: 'phone' | 'accessory';
  icon?: string;
  product_count: number;
}

export interface ShopVariant {
  color: string | null;
  storage: string | null;
  condition: 'new' | 'used';
  battery_health: number | null;
  sell_price_usd: number;
  available_count: number;
}

export interface ShopProduct {
  id: number;
  name: string;
  category_id?: number;
  category_name?: string;
  brand?: string;
  model?: string;
  type: 'phone' | 'accessory';
  sell_price_usd: number;
  sell_price_iqd: number;
  stock_quantity: number;
  notes?: string;
  image_url?: string | null;
  created_at?: string;
  variants: ShopVariant[];
}

export interface ShopCartItem {
  key: string; // productId + variant signature
  product_id: number;
  name: string;
  brand?: string;
  type: 'phone' | 'accessory';
  image_url?: string | null;
  unit_price_usd: number;
  quantity: number;
  max_stock: number;
  variant_label?: string;
}

export interface CustomerCheckoutInfo {
  fullName: string;
  phone: string;
  city: string;
  address: string;
  paymentMethod: 'cash_on_delivery' | 'installment_inquiry' | 'pickup';
  notes: string;
}

export type CurrencyMode = 'both_usd' | 'both_iqd';
export type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'name';
export type ShopTheme = 'dark' | 'light';
