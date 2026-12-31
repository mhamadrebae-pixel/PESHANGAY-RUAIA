export interface OfficialImagePreset {
  id: string;
  label: string;
  brand: string;
  category: 'phone' | 'tablet' | 'accessory';
  keywords: string[];
  url: string;
}

/**
 * کتێبخانەی وێنە فەرمییەکان بە لینک (سفر بایت ستۆرج لە داتابەیس و Upstash!)
 */
export const OFFICIAL_IMAGE_PRESETS: OfficialImagePreset[] = [
  // Apple iPhones
  {
    id: 'iphone-16-pro-max',
    label: 'iPhone 16 Pro Max',
    brand: 'Apple',
    category: 'phone',
    keywords: ['iphone 16 pro max', '16 pro max', 'ئایفۆن ١٦ پرۆ ماکس'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-16-pro-max.jpg',
  },
  {
    id: 'iphone-16-pro',
    label: 'iPhone 16 Pro',
    brand: 'Apple',
    category: 'phone',
    keywords: ['iphone 16 pro', '16 pro'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-16-pro.jpg',
  },
  {
    id: 'iphone-16',
    label: 'iPhone 16',
    brand: 'Apple',
    category: 'phone',
    keywords: ['iphone 16', 'ئایفۆن ١٦'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-16.jpg',
  },
  {
    id: 'iphone-15-pro-max',
    label: 'iPhone 15 Pro Max',
    brand: 'Apple',
    category: 'phone',
    keywords: ['iphone 15 pro max', '15 pro max'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-15-pro-max.jpg',
  },
  {
    id: 'iphone-15-pro',
    label: 'iPhone 15 Pro',
    brand: 'Apple',
    category: 'phone',
    keywords: ['iphone 15 pro', '15 pro'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-15-pro.jpg',
  },
  {
    id: 'iphone-15',
    label: 'iPhone 15',
    brand: 'Apple',
    category: 'phone',
    keywords: ['iphone 15', 'ئایفۆن ١٥'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-15.jpg',
  },
  {
    id: 'iphone-14-pro-max',
    label: 'iPhone 14 Pro Max',
    brand: 'Apple',
    category: 'phone',
    keywords: ['iphone 14 pro', '14 pro max', '14 pro'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-14-pro-max-.jpg',
  },
  {
    id: 'iphone-14',
    label: 'iPhone 14',
    brand: 'Apple',
    category: 'phone',
    keywords: ['iphone 14', 'ئایفۆن ١٤'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-14.jpg',
  },
  {
    id: 'iphone-13',
    label: 'iPhone 13',
    brand: 'Apple',
    category: 'phone',
    keywords: ['iphone 13', 'ئایفۆن ١٣'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/apple-iphone-13.jpg',
  },

  // Samsung Galaxy
  {
    id: 'galaxy-s25-ultra',
    label: 'Galaxy S25 Ultra',
    brand: 'Samsung',
    category: 'phone',
    keywords: ['s25 ultra', 'galaxy s25 ultra', 'سامسۆنگ s25'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-s25-ultra-sm-s938.jpg',
  },
  {
    id: 'galaxy-s25',
    label: 'Galaxy S25',
    brand: 'Samsung',
    category: 'phone',
    keywords: ['galaxy s25', 's25'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-s25-sm-s931.jpg',
  },
  {
    id: 'galaxy-s24-ultra',
    label: 'Galaxy S24 Ultra',
    brand: 'Samsung',
    category: 'phone',
    keywords: ['s24 ultra', 'galaxy s24 ultra'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-s24-ultra-5g-sm-s928-stylus.jpg',
  },
  {
    id: 'galaxy-s24',
    label: 'Galaxy S24',
    brand: 'Samsung',
    category: 'phone',
    keywords: ['galaxy s24', 's24'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-s24-5g-sm-s921.jpg',
  },
  {
    id: 'galaxy-z-fold6',
    label: 'Galaxy Z Fold6',
    brand: 'Samsung',
    category: 'phone',
    keywords: ['fold6', 'z fold', 'fold 6'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-z-fold6.jpg',
  },
  {
    id: 'galaxy-a55',
    label: 'Galaxy A55 5G',
    brand: 'Samsung',
    category: 'phone',
    keywords: ['a55', 'galaxy a55'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-a55.jpg',
  },
  {
    id: 'galaxy-a35',
    label: 'Galaxy A35 5G',
    brand: 'Samsung',
    category: 'phone',
    keywords: ['a35', 'galaxy a35'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-a35.jpg',
  },
  {
    id: 'galaxy-a15',
    label: 'Galaxy A15',
    brand: 'Samsung',
    category: 'phone',
    keywords: ['a15', 'galaxy a15'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-a15-lte-.jpg',
  },

  // Xiaomi & Redmi
  {
    id: 'xiaomi-14-ultra',
    label: 'Xiaomi 14 Ultra',
    brand: 'Xiaomi',
    category: 'phone',
    keywords: ['xiaomi 14 ultra', '14 ultra'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/xiaomi-14-ultra-new.jpg',
  },
  {
    id: 'xiaomi-14t-pro',
    label: 'Xiaomi 14T Pro',
    brand: 'Xiaomi',
    category: 'phone',
    keywords: ['14t pro', 'xiaomi 14t'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/xiaomi-14t-pro.jpg',
  },
  {
    id: 'redmi-note-14-pro',
    label: 'Redmi Note 14 Pro',
    brand: 'Xiaomi',
    category: 'phone',
    keywords: ['note 14', 'redmi note 14'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-14-pro-5g-gl.jpg',
  },
  {
    id: 'redmi-note-13-pro',
    label: 'Redmi Note 13 Pro',
    brand: 'Xiaomi',
    category: 'phone',
    keywords: ['note 13', 'redmi note 13'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/xiaomi-redmi-note-13-pro-5g.jpg',
  },

  // Honor
  {
    id: 'honor-magic6-pro',
    label: 'Honor Magic6 Pro',
    brand: 'Honor',
    category: 'phone',
    keywords: ['magic6', 'magic 6', 'honor magic'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/honor-magic6-pro.jpg',
  },
  {
    id: 'honor-x9b',
    label: 'Honor X9b',
    brand: 'Honor',
    category: 'phone',
    keywords: ['x9b', 'honor x9'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/honor-x9b.jpg',
  },

  // Tablets & iPads
  {
    id: 'ipad-pro-m4',
    label: 'iPad Pro M4',
    brand: 'Apple',
    category: 'tablet',
    keywords: ['ipad pro', 'ئایپاد پرۆ'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/apple-ipad-pro-13-2024.jpg',
  },
  {
    id: 'ipad-air-m2',
    label: 'iPad Air M2',
    brand: 'Apple',
    category: 'tablet',
    keywords: ['ipad air', 'ipad', 'ئایپاد'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/apple-ipad-air-11-2024.jpg',
  },
  {
    id: 'galaxy-tab-s9',
    label: 'Galaxy Tab S9',
    brand: 'Samsung',
    category: 'tablet',
    keywords: ['tab s9', 'galaxy tab', 'تابلێت'],
    url: 'https://fdn2.gsmarena.com/vv/bigpic/samsung-galaxy-tab-s9-5g.jpg',
  },

  // Official Apple Accessories
  {
    id: 'airpods-pro-2',
    label: 'AirPods Pro 2',
    brand: 'Apple',
    category: 'accessory',
    keywords: ['airpods pro', 'ئێربۆدز پرۆ', 'ئێربۆد'],
    url: 'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MTJV3?wid=600&hei=600&fmt=jpeg&qlt=90',
  },
  {
    id: 'airpods-4',
    label: 'AirPods 4',
    brand: 'Apple',
    category: 'accessory',
    keywords: ['airpods 4', 'airpods', 'هێتفۆن'],
    url: 'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/airpods-4-anc-select-202409?wid=600&hei=600&fmt=jpeg&qlt=90',
  },
  {
    id: 'apple-20w-charger',
    label: 'Apple 20W Charger',
    brand: 'Apple',
    category: 'accessory',
    keywords: ['20w', 'charger', 'adapter', 'کەلە', 'بارگاویکەرەوە', 'ئەداپتەر'],
    url: 'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MU7T2_GEO_US?wid=600&hei=600&fmt=jpeg&qlt=90',
  },
  {
    id: 'apple-usbc-cable',
    label: 'USB-C Fast Cable',
    brand: 'Apple',
    category: 'accessory',
    keywords: ['cable', 'usb-c', 'کێبڵ', 'وایەر'],
    url: 'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MQKJ3?wid=600&hei=600&fmt=jpeg&qlt=90',
  },
  {
    id: 'apple-magsafe-case',
    label: 'MagSafe Cover / Case',
    brand: 'Apple',
    category: 'accessory',
    keywords: ['case', 'cover', 'magsafe', 'کەڤەر', 'بەرگ'],
    url: 'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MA7E4?wid=600&hei=600&fmt=jpeg&qlt=90',
  },
];

/**
 * دۆزینەوەی خۆکاری وێنەی فەرمی گونجاو بەپێی ناوی کاڵا
 */
export function findMatchingOfficialImage(name: string, brand?: string): OfficialImagePreset | null {
  const hay = `${brand || ''} ${name || ''}`.toLowerCase().trim();
  if (!hay) return null;

  let bestMatch: OfficialImagePreset | null = null;
  let bestScore = 0;

  for (const preset of OFFICIAL_IMAGE_PRESETS) {
    for (const kw of preset.keywords) {
      if (hay.includes(kw.toLowerCase())) {
        const score = kw.length;
        if (score > bestScore) {
          bestScore = score;
          bestMatch = preset;
        }
      }
    }
  }
  return bestMatch;
}

export interface CompressedImageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

/**
 * بچووککردنەوە و پەستێنینی خۆکاری وێنە لەناو وێبگەڕدا (بۆ WebP/JPEG کەمتر لە 45KB)
 * بۆ ئەوەی قەبارەی SQLite و Upstash Redis بە بچووکی بمێنێتەوە!
 */
export async function compressImageFileToDataUrl(
  file: File,
  options: { maxDim?: number; maxBytes?: number } = {}
): Promise<CompressedImageResult> {
  const maxDim = options.maxDim ?? 480;
  const maxBytes = options.maxBytes ?? 45 * 1024; // 45 KB target

  if (!file.type.startsWith('image/')) {
    throw new Error('تکایە تەنها فایلی وێنە (JPG, PNG, WebP) هەڵبژێرە.');
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('نەتوانرا وێنەکە بخوێنرێتەوە.'));
      image.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('هەڵە لە خوێندنەوەی فایل.'));
    reader.readAsDataURL(file);
  });

  // هەژمارکردنی قەبارەی نوێ بە پاراستنی ڕێژەی پان و بەرزی
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxDim || height > maxDim) {
    if (width >= height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('وێبگەڕەکەت پشتگیری پەستێنینی وێنە ناکات.');
  }

  // پاشبنەمای سپی بۆ PNG ـەکان تا لە JPEG/WebP جوان دەرکەوێت
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  // تاقیکردنەوەی WebP سەرەتا، پاشان JPEG بە دابەزاندنی کوالێتی تا دەگاتە خوار maxBytes
  const mimeCandidates = ['image/webp', 'image/jpeg'];
  let bestDataUrl = '';

  for (const mime of mimeCandidates) {
    for (let quality = 0.82; quality >= 0.35; quality -= 0.1) {
      const dataUrl = canvas.toDataURL(mime, quality);
      if (!bestDataUrl || dataUrl.length < bestDataUrl.length) {
        bestDataUrl = dataUrl;
      }
      if (dataUrl.length <= maxBytes * 1.37) {
        return {
          dataUrl,
          originalBytes: file.size,
          compressedBytes: Math.round((dataUrl.length * 3) / 4),
          width,
          height,
        };
      }
    }
  }

  // ئەگەر هێشتا گەورە بوو، قەبارە زیاتر بچووک دەکەینەوە (320px)
  const smallCanvas = document.createElement('canvas');
  const scale = 320 / Math.max(width, height);
  smallCanvas.width = Math.max(1, Math.round(width * scale));
  smallCanvas.height = Math.max(1, Math.round(height * scale));
  const sCtx = smallCanvas.getContext('2d')!;
  sCtx.fillStyle = '#ffffff';
  sCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
  sCtx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);

  const fallbackUrl = smallCanvas.toDataURL('image/jpeg', 0.6);
  const chosen = fallbackUrl.length < bestDataUrl.length ? fallbackUrl : bestDataUrl;

  return {
    dataUrl: chosen,
    originalBytes: file.size,
    compressedBytes: Math.round((chosen.length * 3) / 4),
    width: smallCanvas.width,
    height: smallCanvas.height,
  };
}

export function formatKb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
