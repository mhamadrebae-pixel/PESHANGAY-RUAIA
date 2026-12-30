import { CustomerCheckoutInfo, ShopCartItem, ShopInfo, ShopProduct, ShopVariant } from './types';

/**
 * گۆڕینی ژمارەی مۆبایلی کوردستان/عێراق بۆ فۆرماتی نێودەوڵەتی واتسئەپ (9647xxxxxxxxx)
 */
export function normalizeWhatsAppPhone(raw?: string): string {
  if (!raw) return '';
  let digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';

  if (digits.startsWith('00964')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('07') && digits.length === 11) {
    digits = '964' + digits.slice(1);
  } else if (digits.startsWith('7') && digits.length === 10) {
    digits = '964' + digits;
  }
  return digits;
}

/**
 * هەژمارکردنی نرخی دینار لە دۆلارەوە بەپێی نرخی ڕۆژ (گردکردنەوە بۆ نزیکترین ٢٥٠ دینار)
 */
export function usdToIqd(usd: number, exchangeRate: number): number {
  const rate = exchangeRate > 0 ? exchangeRate : 153000;
  const raw = (usd * rate) / 100;
  return Math.round(raw / 250) * 250;
}

export function formatUsd(amount: number): string {
  const n = Number(amount) || 0;
  return `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

export function formatIqd(amount: number): string {
  const n = Math.round(Number(amount) || 0);
  return `${n.toLocaleString('en-US')} د.ع`;
}

export function formatVariantLabel(v: ShopVariant): string {
  const parts: string[] = [];
  if (v.storage) parts.push(v.storage);
  if (v.color) parts.push(v.color);
  parts.push(v.condition === 'used' ? 'بەکارهاتوو' : 'نوێ');
  if (v.condition === 'used' && v.battery_health) {
    parts.push(`پاتری ${v.battery_health}%`);
  }
  return parts.join(' • ');
}

const PAYMENT_LABELS: Record<CustomerCheckoutInfo['paymentMethod'], string> = {
  cash_on_delivery: 'کاش لە کاتی وەرگرتن (Cash on Delivery)',
  installment_inquiry: 'پرسیار و داواکاری بە قیست (Installment)',
  pickup: 'وەرگرتن لە دوکان (Store Pickup)',
};

/**
 * دروستکردنی دەقی ڕێکوپێکی داواکاری سەبەتە بۆ واتسئەپ
 */
export function buildCartWhatsAppMessage(
  items: ShopCartItem[],
  customer: CustomerCheckoutInfo,
  shop: ShopInfo
): string {
  const exchangeRate = Number(shop.exchange_rate) || 153000;
  const totalUsd = items.reduce((sum, item) => sum + item.unit_price_usd * item.quantity, 0);
  const totalIqd = usdToIqd(totalUsd, exchangeRate);

  const lines: string[] = [
    `🛍️ *داواکاری نوێ لە فرۆشگای ئۆنڵاینی ${shop.shop_name}*`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `📦 *لیستی کاڵا داواکراوەکان:*`,
  ];

  items.forEach((item, idx) => {
    const lineUsd = item.unit_price_usd * item.quantity;
    const lineIqd = usdToIqd(lineUsd, exchangeRate);
    lines.push(
      `${idx + 1}. *${item.name}*${item.variant_label ? ` (${item.variant_label})` : ''}`
    );
    lines.push(
      `   ▫️ ژمارە: ${item.quantity} دانە × ${formatUsd(item.unit_price_usd)} = *${formatUsd(lineUsd)}* (${formatIqd(lineIqd)})`
    );
  });

  lines.push(`━━━━━━━━━━━━━━━━━━━━`);
  lines.push(`💰 *کۆی گشتی:* *${formatUsd(totalUsd)}*`);
  lines.push(`💵 *بە دینار:* ${formatIqd(totalIqd)} (نرخی دۆلار: ${exchangeRate.toLocaleString('en-US')})`);
  lines.push(`━━━━━━━━━━━━━━━━━━━━`);
  lines.push(`👤 *زانیاری کڕیار:*`);
  lines.push(`▫️ ناو: ${customer.fullName.trim()}`);
  lines.push(`▫️ مۆبایل: ${customer.phone.trim()}`);
  lines.push(`▫️ شار: ${customer.city}`);
  if (customer.address.trim()) {
    lines.push(`▫️ ناونیشان: ${customer.address.trim()}`);
  }
  lines.push(`▫️ شێوازی وەرگرتن/پارەدان: ${PAYMENT_LABELS[customer.paymentMethod]}`);
  if (customer.notes.trim()) {
    lines.push(`📝 تێبینی: ${customer.notes.trim()}`);
  }
  lines.push(`━━━━━━━━━━━━━━━━━━━━`);
  lines.push(`سوپاس، چاوەڕوانی دڵنیاکردنەوەتانم 🙏`);

  return lines.join('\n');
}

/**
 * دروستکردنی دەقی داواکاری خێرا بۆ تاکە کاڵایەک
 */
export function buildQuickProductWhatsAppMessage(
  product: ShopProduct,
  shop: ShopInfo,
  variant?: ShopVariant | null,
  quantity = 1
): string {
  const exchangeRate = Number(shop.exchange_rate) || 153000;
  const priceUsd = variant ? variant.sell_price_usd : product.sell_price_usd;
  const totalUsd = priceUsd * quantity;
  const totalIqd = usdToIqd(totalUsd, exchangeRate);

  const lines: string[] = [
    `سڵاو ${shop.shop_name} 👋`,
    `دەمەوێت ئەم کاڵایە داوا بکەم:`,
    ``,
    `📱 *${product.name}*`,
  ];

  if (variant) {
    lines.push(`✨ تایبەتمەندی: ${formatVariantLabel(variant)}`);
  }
  lines.push(`🔢 ژمارە: ${quantity} دانە`);
  lines.push(`💰 نرخ: *${formatUsd(totalUsd)}* (${formatIqd(totalIqd)})`);
  lines.push(``);
  lines.push(`تکایە ئایا بەردەستە؟`);

  return lines.join('\n');
}

export function buildWhatsAppUrl(shop: ShopInfo, message: string): string {
  const phone = normalizeWhatsAppPhone(shop.shop_whatsapp || shop.shop_phone_1 || shop.shop_phone_2);
  const encoded = encodeURIComponent(message);
  return phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
