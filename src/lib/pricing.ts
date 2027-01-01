import type { BindingType, DiscountTier, PricingConfig, QuoteInput, QuoteResult } from '../types/print';

export const BINDING_OPTIONS: Array<{
  id: BindingType;
  label: string;
  feePerCopy: number;
}> = [
  { id: 'none', label: '不装订（散页）', feePerCopy: 0 },
  { id: 'staple', label: '左上角订书钉', feePerCopy: 0 },
  { id: 'ring', label: '打孔活页夹', feePerCopy: 2 },
  { id: 'glue', label: '热熔胶装成册', feePerCopy: 3 },
];

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  simplexRatePerSide: 0.1,
  duplexBillingMode: 'per_side',
  duplexRatePerSide: 0.08,
  duplexRatePerSheet: 0.15,
  shippingEnabled: true,
  baseShippingFee: 6,
  freeShippingThreshold: 20,
  discountTiers: [
    { id: 't1', minAmount: 50, discount: 3, enabled: true },
    { id: 't2', minAmount: 100, discount: 8, enabled: true },
  ],
};

export function roundMoney(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function getBindingFee(type: BindingType): number {
  return BINDING_OPTIONS.find((item) => item.id === type)?.feePerCopy ?? 0;
}

function findBestDiscount(subtotal: number, tiers: DiscountTier[]): {
  applied: DiscountTier | null;
  next: { tier: DiscountTier; remaining: number } | null;
} {
  const active = tiers
    .filter((t) => t.enabled && t.minAmount > 0 && t.discount > 0)
    .sort((a, b) => a.minAmount - b.minAmount);

  let applied: DiscountTier | null = null;
  let next: { tier: DiscountTier; remaining: number } | null = null;

  for (const tier of active) {
    if (subtotal >= tier.minAmount) {
      if (!applied || tier.discount >= applied.discount) {
        applied = tier;
      }
    } else if (!next) {
      next = {
        tier,
        remaining: roundMoney(tier.minAmount - subtotal),
      };
    }
  }

  return { applied, next };
}

export function calculatePrintQuote(input: QuoteInput): QuoteResult {
  const safePages = Math.max(0, Math.floor(input.inputPages));
  const safeCopies = Math.max(1, Math.floor(input.copies));
  const { nUp, duplex, bindingType, pricing } = input;

  if (safePages === 0) {
    return {
      inputPages: 0,
      imposedSides: 0,
      physicalSheetsPerCopy: 0,
      totalSides: 0,
      totalSheets: 0,
      baselineSheets: 0,
      savedSheets: 0,
      paperSavedPercent: 0,
      rawPrintFee: 0,
      bindingFeePerCopy: getBindingFee(bindingType),
      bindingFeeTotal: 0,
      subtotal: 0,
      appliedDiscount: null,
      discountAmount: 0,
      nextDiscountTier: findBestDiscount(0, pricing.discountTiers).next,
      afterDiscount: 0,
      freeShipping: false,
      shippingFee: 0,
      remainingForFreeShipping: pricing.shippingEnabled ? roundMoney(Math.max(0, pricing.freeShippingThreshold)) : 0,
      total: 0,
      baselineCost: 0,
      savedMoney: 0,
    };
  }

  const imposedSides = Math.ceil(safePages / nUp);
  const physicalSheetsPerCopy = duplex ? Math.ceil(imposedSides / 2) : imposedSides;
  const totalSides = imposedSides * safeCopies;
  const totalSheets = physicalSheetsPerCopy * safeCopies;

  const baselineSheets = safePages * safeCopies;
  const savedSheets = Math.max(0, baselineSheets - totalSheets);
  const paperSavedPercent = baselineSheets > 0 ? Math.round((savedSheets / baselineSheets) * 100) : 0;

  let rawPrintFee = 0;
  if (!duplex) {
    rawPrintFee = roundMoney(totalSides * Math.max(0, pricing.simplexRatePerSide));
  } else if (pricing.duplexBillingMode === 'per_sheet') {
    rawPrintFee = roundMoney(totalSheets * Math.max(0, pricing.duplexRatePerSheet));
  } else {
    rawPrintFee = roundMoney(totalSides * Math.max(0, pricing.duplexRatePerSide));
  }

  const bindingFeePerCopy = getBindingFee(bindingType);
  const bindingFeeTotal = roundMoney(bindingFeePerCopy * safeCopies);
  const subtotal = roundMoney(rawPrintFee + bindingFeeTotal);

  const { applied: appliedDiscount, next: nextDiscountTier } = findBestDiscount(
    subtotal,
    pricing.discountTiers
  );
  const discountAmount = appliedDiscount ? roundMoney(Math.min(subtotal, appliedDiscount.discount)) : 0;
  const afterDiscount = roundMoney(Math.max(0, subtotal - discountAmount));

  const freeThreshold = Math.max(0, pricing.freeShippingThreshold);
  const freeShipping = !pricing.shippingEnabled || (freeThreshold > 0 && subtotal >= freeThreshold);
  const shippingFee =
    pricing.shippingEnabled && !freeShipping ? roundMoney(Math.max(0, pricing.baseShippingFee)) : 0;
  const remainingForFreeShipping =
    pricing.shippingEnabled && freeThreshold > subtotal ? roundMoney(freeThreshold - subtotal) : 0;

  const total = roundMoney(afterDiscount + shippingFee);

  // Baseline comparison: 1-up simplex printing with the same binding/shipping rules
  const baselinePrintFee = roundMoney(baselineSheets * Math.max(0, pricing.simplexRatePerSide));
  const baselineSubtotal = roundMoney(baselinePrintFee + bindingFeeTotal);
  const baselineDiscount = findBestDiscount(baselineSubtotal, pricing.discountTiers).applied;
  const baselineAfterDiscount = roundMoney(
    Math.max(0, baselineSubtotal - (baselineDiscount ? Math.min(baselineSubtotal, baselineDiscount.discount) : 0))
  );
  const baselineFreeShip =
    !pricing.shippingEnabled || (freeThreshold > 0 && baselineSubtotal >= freeThreshold);
  const baselineShipping =
    pricing.shippingEnabled && !baselineFreeShip ? roundMoney(Math.max(0, pricing.baseShippingFee)) : 0;
  const baselineCost = roundMoney(baselineAfterDiscount + baselineShipping);
  const savedMoney = roundMoney(Math.max(0, baselineCost - total));

  return {
    inputPages: safePages,
    imposedSides,
    physicalSheetsPerCopy,
    totalSides,
    totalSheets,
    baselineSheets,
    savedSheets,
    paperSavedPercent,
    rawPrintFee,
    bindingFeePerCopy,
    bindingFeeTotal,
    subtotal,
    appliedDiscount,
    discountAmount,
    nextDiscountTier,
    afterDiscount,
    freeShipping,
    shippingFee,
    remainingForFreeShipping,
    total,
    baselineCost,
    savedMoney,
  };
}

export function formatMoney(val: number): string {
  return `¥${val.toFixed(2)}`;
}

export function formatQuoteText(
  quote: QuoteResult,
  meta: {
    fileNames: string[];
    nUp: 1 | 2 | 4;
    duplex: boolean;
    copies: number;
    bindingType: BindingType;
    freeShippingThreshold: number;
    shippingEnabled: boolean;
  }
): string {
  const bindingLabel = BINDING_OPTIONS.find((b) => b.id === meta.bindingType)?.label ?? '不装订';
  const filesLabel =
    meta.fileNames.length === 0
      ? '手动输入页数'
      : meta.fileNames.length === 1
        ? meta.fileNames[0]
        : `${meta.fileNames[0]} 等 ${meta.fileNames.length} 个文件`;

  const shippingPart = !meta.shippingEnabled
    ? '运费：自提/不含运费'
    : quote.freeShipping
      ? `运费：¥0.00（已满 ${meta.freeShippingThreshold} 元包邮）`
      : `运费：${formatMoney(quote.shippingFee)}（再凑 ${formatMoney(quote.remainingForFreeShipping)} 免邮）`;

  const discountPart =
    quote.appliedDiscount && quote.discountAmount > 0
      ? `\n• 满减优惠：-${formatMoney(quote.discountAmount)}（满 ${quote.appliedDiscount.minAmount} 减 ${quote.appliedDiscount.discount}）`
      : '';

  const savingsPart =
    quote.savedSheets > 0 || quote.savedMoney > 0
      ? `\n• 省纸省钱：较原版单面少用 ${quote.savedSheets} 张纸（省 ${quote.paperSavedPercent}%），预估省 ${formatMoney(quote.savedMoney)}`
      : '';

  return [
    '【PrintCalc × 一毛快印 打印核算单】',
    `• 文件：${filesLabel}`,
    `• 规格：80g 护眼加厚纸｜${meta.nUp}合1拼版｜${meta.duplex ? '黑白双面' : '黑白单面'}｜${bindingLabel}｜×${meta.copies} 份`,
    `• 用纸：原始 ${quote.inputPages} 页 → 拼版后 ${quote.imposedSides} 面/份 → 实需 ${quote.totalSheets} 张纸`,
    `• 打印费：${formatMoney(quote.rawPrintFee)}${quote.bindingFeeTotal > 0 ? `｜装订费：${formatMoney(quote.bindingFeeTotal)}` : ''}${discountPart}`,
    `• ${shippingPart}`,
    `• 合计总价：${formatMoney(quote.total)}${savingsPart}`,
    '（文件已在本地核对页数与拼版，零上传云端）',
  ].join('\n');
}
