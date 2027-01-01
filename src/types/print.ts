export type NUpMode = 1 | 2 | 4;

export type DuplexBillingMode = 'per_side' | 'per_sheet';

export type BindingType = 'none' | 'staple' | 'glue' | 'ring';

export interface DiscountTier {
  id: string;
  minAmount: number;
  discount: number;
  enabled: boolean;
}

export interface PricingConfig {
  simplexRatePerSide: number;
  duplexBillingMode: DuplexBillingMode;
  duplexRatePerSide: number;
  duplexRatePerSheet: number;
  shippingEnabled: boolean;
  baseShippingFee: number;
  freeShippingThreshold: number;
  discountTiers: DiscountTier[];
}

export interface UploadedPdfItem {
  id: string;
  name: string;
  size: number;
  pageCount: number;
  bytes: Uint8Array;
  isSample?: boolean;
}

export interface InkSaverSettings {
  enabled: boolean;
  whiteClip: number; // 120 - 255, luminance >= whiteClip becomes pure white (255)
  contrast: number; // 0.8 - 2.4
  brightness: number; // -40 to +40
  pureBw: boolean; // Crisp threshold mode for dark scans / slides
  threshold: number; // 80 - 210 when pureBw enabled
}

export interface ImpositionOptions {
  nUp: NUpMode;
  marginPt: number;
  gapPt: number;
  bindingGutterPt: number;
  mirrorBindingGutter: boolean;
  drawCutLines: boolean;
  drawSlotBorder: boolean;
  showFooterTag: boolean;
}

export interface QuoteInput {
  inputPages: number;
  nUp: NUpMode;
  duplex: boolean;
  copies: number;
  bindingType: BindingType;
  pricing: PricingConfig;
}

export interface QuoteResult {
  inputPages: number;
  imposedSides: number;
  physicalSheetsPerCopy: number;
  totalSides: number;
  totalSheets: number;
  baselineSheets: number;
  savedSheets: number;
  paperSavedPercent: number;
  rawPrintFee: number;
  bindingFeePerCopy: number;
  bindingFeeTotal: number;
  subtotal: number;
  appliedDiscount: DiscountTier | null;
  discountAmount: number;
  nextDiscountTier: { tier: DiscountTier; remaining: number } | null;
  afterDiscount: number;
  freeShipping: boolean;
  shippingFee: number;
  remainingForFreeShipping: number;
  total: number;
  baselineCost: number;
  savedMoney: number;
}

export type ExportMode = 'vector' | 'ink-saved-raster';
