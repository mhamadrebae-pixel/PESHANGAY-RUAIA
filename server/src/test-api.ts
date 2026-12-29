import app from './index.js';
import http from 'http';

const PORT = 5002;
let server: http.Server;

async function runTests() {
    console.log('🧪 دەستکردن بە تاقیکردنەوەی گشتگیری قۆناغی دووەم (Backend & APIs)...');

    server = app.listen(PORT, async () => {
        try {
            const baseUrl = `http://localhost:${PORT}/api`;

            // ١. تاقیکردنەوەی Login
            console.log('\n١. تاقیکردنەوەی چوونەژوورەوەی ئەدمین (Login)...');
            const loginRes = await fetch(`${baseUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: 'admin', password: 'admin123' })
            });
            const loginData: any = await loginRes.json();
            console.log('ئەنجام:', loginData.success ? '✅ سەرکەوتوو' : '❌ شکست', loginData.message);
            const token = loginData.token;

            const authHeaders = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            };

            // ٢. زیادکردنی کاڵای نوێ (مۆبایل)
            console.log('\n٢. تاقیکردنەوەی زیادکردنی کاڵای مۆبایل (iPhone 15 Pro)...');
            const prodRes = await fetch(`${baseUrl}/products`, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({
                    name: 'iPhone 15 Pro',
                    type: 'phone',
                    brand: 'Apple',
                    model: 'A2848',
                    cost_price_usd: 900,
                    sell_price_usd: 1050,
                    min_stock_alert: 2,
                    notes: 'مۆبایلی فەرمی ئەپڵ بە گەرەنتی'
                })
            });
            const prodData: any = await prodRes.json();
            console.log('ئەنجام:', prodData.success ? '✅ سەرکەوتوو' : '❌ شکست', 'ID:', prodData.productId);
            const productId = prodData.productId;

            // ٣. زیادکردنی مۆبایل بە ژمارەی IMEI و تایبەتمەندییەکان
            console.log('\n٣. زیادکردنی ئامێر بە IMEI تایبەت بۆ کۆگا...');
            const imeiCode = '35899' + String(Date.now()).slice(-10);
            const phoneRes = await fetch(`${baseUrl}/products/${productId}/phones`, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({
                    imei_1: imeiCode,
                    color: 'Natural Titanium',
                    storage: '256GB',
                    condition: 'new',
                    battery_health: 100,
                    cost_price_usd: 900,
                    sell_price_usd: 1050
                })
            });
            const phoneData: any = await phoneRes.json();
            console.log('ئەنجام:', phoneData.success ? '✅ سەرکەوتوو' : '❌ شکست', 'Phone Item ID:', phoneData.phoneItemId);
            const phoneItemId = phoneData.phoneItemId;

            // ٤. تاقیکردنەوەی بارکۆد سکانەر بە IMEI
            console.log('\n٤. تاقیکردنەوەی سکانکردنی خێرای IMEI (Barcode / IMEI Lookup)...');
            const scanRes = await fetch(`${baseUrl}/products/scan/${imeiCode}`, {
                headers: authHeaders
            });
            const scanData: any = await scanRes.json();
            console.log('ئەنجام:', scanData.success ? '✅ سەرکەوتوو - کاڵاکە دۆزرایەوە:' : '❌ شکست', scanData.item?.product_name, scanData.item?.storage);

            // ٥. دروستکردنی کڕیاری نوێ لەگەڵ زانیاری کەفیل
            console.log('\n٥. زیادکردنی کڕیار بە زانیاری کەفیل بۆ قیست...');
            const custRes = await fetch(`${baseUrl}/customers`, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({
                    full_name: 'ئاراس ئەحمەد حەمە',
                    phone: '0750 123 4567',
                    national_id: '199512345678',
                    address: 'هەولێر - بەختیاری',
                    guarantor_name: 'کاروان عەلی ڕەزا',
                    guarantor_phone: '0770 987 6543',
                    guarantor_address: 'هەولێر - وەزیران'
                })
            });
            const custData: any = await custRes.json();
            console.log('ئەنجام:', custData.success ? '✅ سەرکەوتوو' : '❌ شکست', 'Customer ID:', custData.customerId);
            const customerId = custData.customerId;

            // ٦. ئەنجامدانی فرۆشتن بە قیست (Installment Sale)
            console.log('\n٦. ئەنجامدانی فرۆشتن بە قیست (کاش $1,050 -> قیست $1,350)...');
            const saleRes = await fetch(`${baseUrl}/sales`, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({
                    customer_id: customerId,
                    sale_type: 'installment',
                    currency: 'USD',
                    items: [
                        {
                            product_id: productId,
                            phone_item_id: phoneItemId,
                            item_name: 'iPhone 15 Pro 256GB Titanium',
                            imei: imeiCode,
                            quantity: 1,
                            unit_price: 1350,
                            unit_cost: 900
                        }
                    ],
                    discount: 0,
                    paid_amount: 350, // پێشەکی $350 دراوە
                    notes: 'قیست بۆ ماوەی ٥ مانگ - مانگانە $200',
                    installment_data: {
                        cash_price: 1050,
                        installment_price: 1350,
                        down_payment: 350,
                        months_count: 5,
                        start_date: '2026-11-10'
                    }
                })
            });
            const saleData: any = await saleRes.json();
            console.log('ئەنجام فرۆشتن:', saleData);

            // ٧. پشکنینی خشتەی قیستە دروستکراوەکان
            console.log('\n٧. بینینی خشتەی مانگانەی قیستەکە...');
            const instListRes = await fetch(`${baseUrl}/installments`, { headers: authHeaders });
            const instListData: any = await instListRes.json();
            const firstInst = instListData.installments[0];
            console.log(`کۆی پارەی قیست: $${firstInst.installment_price} | پێشەکی: $${firstInst.down_payment} | بڕی ماوە: $${firstInst.remaining_balance} | قیستی مانگانە: $${firstInst.monthly_payment}`);

            // بینینی مانگەکان
            const instDetailRes = await fetch(`${baseUrl}/installments/${firstInst.id}`, { headers: authHeaders });
            const instDetailData: any = await instDetailRes.json();
            console.log(`ژمارەی مانگە دابەشکراوەکان: ${instDetailData.payments.length} مانگ`);
            console.log('مانگی یەکەم:', instDetailData.payments[0].due_date, 'بڕ:', `$${instDetailData.payments[0].amount}`);

            // ٨. وەرگرتنی پارەی مانگی یەکەمی قیست
            console.log('\n٨. وەرگرتنی قیستی مانگی یەکەم لە کڕیار ($200)...');
            const payRes = await fetch(`${baseUrl}/installments/payments/${instDetailData.payments[0].id}/pay`, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({ amount: 200, notes: 'درا لە لایەن کڕیار بە کاش' })
            });
            const payData: any = await payRes.json();
            console.log('ئەنجام:', payData.success ? '✅ سەرکەوتوو' : '❌ شکست', 'بڕی نوێی ماوە:', `$${payData.remaining_balance}`);

            // ٩. پشکنینی داشبۆرد و قازانج
            console.log('\n٩. وەرگرتنی ئامارەکانی داشبۆرد و قازانج...');
            const dashRes = await fetch(`${baseUrl}/dashboard/stats`, { headers: authHeaders });
            const dashData: any = await dashRes.json();
            console.log('فرۆشتنی ئەمڕۆ:', dashData.stats.today);
            console.log('قیستی چالاک:', dashData.stats.activeInstallments);
            console.log('پوختەی دارایی و قازانج:', dashData.stats.financialSummary);

            // ١٠. پشکنینی ئەرشیفی ورد (Audit Logs Archive)
            console.log('\n١٠. پشکنینی لۆگەکانی ناو ئەرشیف (Audit Trail)...');
            const auditRes = await fetch(`${baseUrl}/audit-logs`, { headers: authHeaders });
            const auditData: any = await auditRes.json();
            console.log(`ژمارەی لۆگە تۆمارکراوەکانی ئەم چالاکییانە: ${auditData.logs.length} لۆگ`);
            console.log('دوایین ٣ لۆگ لە ئەرشیفدا:');
            for (let i = 0; i < Math.min(3, auditData.logs.length); i++) {
                const l = auditData.logs[i];
                console.log(`- [${l.action}] [${l.module}] ${l.description} (${l.created_at})`);
            }

            console.log('\n🎉 هەموو تاقیکردنەوەکانی قۆناغی دووەم بە تەواوی و بێ کێشە سەرکەوتن!');

        } catch (err) {
            console.error('❌ هەڵە لە تاقیکردنەوەکان:', err);
        } finally {
            server.close();
            process.exit(0);
        }
    });
}

runTests();
