export const COMMERCE_CONFIG = {
  brandName: 'PrintCalc',
  brandSubtitle: '省纸拼版打印核算台',
  partnerPrintShop: '一毛快印（80g 护眼加厚纸 · 黑白激光）',
  ifdianUrl: 'https://ifdian.net/item/b330d68c04ca11f2833e525400c8052f',
  ifdianCreatorUrl: 'https://ifdian.net/a/mocard',
  xianyuUrl: 'https://www.goofish.com/item?id=1110698019365',
  printServiceXianyuUrl: 'https://www.goofish.com/item?id=1114365576379',
  mocardSiteUrl: 'https://2455418937wang-coder.github.io/mocard/',
  pricing: {
    ifdianPrice: '¥19.9',
    xianyuPrice: '¥14.9',
    originalPrice: '¥39.9',
    freeMaxExportPages: 40,
  },
} as const;

export const PRICING_PRESETS = [
  {
    id: 'yimao-80g',
    label: '一毛快印 · 80g 护眼纸',
    badge: '默认推荐',
    config: {
      simplexRatePerSide: 0.1,
      duplexBillingMode: 'per_side' as const,
      duplexRatePerSide: 0.08,
      duplexRatePerSheet: 0.15,
      shippingEnabled: true,
      baseShippingFee: 6,
      freeShippingThreshold: 20,
      discountTiers: [
        { id: 't1', minAmount: 50, discount: 3, enabled: true },
        { id: 't2', minAmount: 100, discount: 8, enabled: true },
      ],
    },
  },
  {
    id: 'campus-shop',
    label: '线下校园打印店参考',
    badge: '对比基准',
    config: {
      simplexRatePerSide: 0.2,
      duplexBillingMode: 'per_side' as const,
      duplexRatePerSide: 0.15,
      duplexRatePerSheet: 0.3,
      shippingEnabled: false,
      baseShippingFee: 0,
      freeShippingThreshold: 0,
      discountTiers: [
        { id: 't1', minAmount: 30, discount: 2, enabled: false },
        { id: 't2', minAmount: 80, discount: 5, enabled: false },
      ],
    },
  },
  {
    id: 'bulk-exam',
    label: '考研资料大单 · 双面特惠',
    badge: '刷题推荐',
    config: {
      simplexRatePerSide: 0.1,
      duplexBillingMode: 'per_sheet' as const,
      duplexRatePerSide: 0.07,
      duplexRatePerSheet: 0.13,
      shippingEnabled: true,
      baseShippingFee: 6,
      freeShippingThreshold: 20,
      discountTiers: [
        { id: 't1', minAmount: 40, discount: 3, enabled: true },
        { id: 't2', minAmount: 80, discount: 7, enabled: true },
        { id: 't3', minAmount: 150, discount: 15, enabled: true },
      ],
    },
  },
] as const;
