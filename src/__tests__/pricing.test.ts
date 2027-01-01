import { describe, expect, it } from 'vitest';
import { calculatePrintQuote, DEFAULT_PRICING_CONFIG, formatQuoteText } from '../lib/pricing';

describe('calculatePrintQuote', () => {
  it('handles zero pages cleanly', () => {
    const q = calculatePrintQuote({
      inputPages: 0,
      nUp: 2,
      duplex: true,
      copies: 1,
      bindingType: 'none',
      pricing: DEFAULT_PRICING_CONFIG,
    });
    expect(q.totalSheets).toBe(0);
    expect(q.total).toBe(0);
    expect(q.savedSheets).toBe(0);
    expect(q.shippingFee).toBe(0);
  });

  it('calculates default 一毛快印 simplex 1-up correctly below free shipping threshold', () => {
    const q = calculatePrintQuote({
      inputPages: 100,
      nUp: 1,
      duplex: false,
      copies: 1,
      bindingType: 'none',
      pricing: DEFAULT_PRICING_CONFIG,
    });
    // 100 * 0.1 = 10.00 print + 6.00 shipping = 16.00
    expect(q.imposedSides).toBe(100);
    expect(q.totalSheets).toBe(100);
    expect(q.rawPrintFee).toBe(10);
    expect(q.freeShipping).toBe(false);
    expect(q.shippingFee).toBe(6);
    expect(q.remainingForFreeShipping).toBe(10);
    expect(q.total).toBe(16);
    expect(q.savedSheets).toBe(0);
  });

  it('triggers free shipping at ¥20 and discount tier at ¥50+', () => {
    const q = calculatePrintQuote({
      inputPages: 520,
      nUp: 1,
      duplex: false,
      copies: 1,
      bindingType: 'none',
      pricing: DEFAULT_PRICING_CONFIG,
    });
    // 520 * 0.1 = 52.00 >= 20 free shipping, >= 50 discount 3 => 49.00
    expect(q.rawPrintFee).toBe(52);
    expect(q.freeShipping).toBe(true);
    expect(q.shippingFee).toBe(0);
    expect(q.discountAmount).toBe(3);
    expect(q.total).toBe(49);
    expect(q.nextDiscountTier?.tier.minAmount).toBe(100);
    expect(q.nextDiscountTier?.remaining).toBe(48);
  });

  it('computes 2-up duplex savings accurately', () => {
    const q = calculatePrintQuote({
      inputPages: 120,
      nUp: 2,
      duplex: true,
      copies: 1,
      bindingType: 'none',
      pricing: DEFAULT_PRICING_CONFIG,
    });
    // 120 pages -> 60 imposed sides -> 30 physical sheets
    // baseline 120 sheets -> saved 90 sheets (75%)
    expect(q.imposedSides).toBe(60);
    expect(q.physicalSheetsPerCopy).toBe(30);
    expect(q.totalSheets).toBe(30);
    expect(q.savedSheets).toBe(90);
    expect(q.paperSavedPercent).toBe(75);
    expect(q.rawPrintFee).toBe(4.8); // 60 sides * 0.08
  });

  it('supports 4-up duplex per-sheet billing mode with binding fee and multiple copies', () => {
    const q = calculatePrintQuote({
      inputPages: 81,
      nUp: 4,
      duplex: true,
      copies: 2,
      bindingType: 'glue',
      pricing: {
        ...DEFAULT_PRICING_CONFIG,
        duplexBillingMode: 'per_sheet',
        duplexRatePerSheet: 0.15,
      },
    });
    // ceil(81 / 4) = 21 sides -> ceil(21 / 2) = 11 sheets/copy * 2 copies = 22 sheets
    expect(q.imposedSides).toBe(21);
    expect(q.physicalSheetsPerCopy).toBe(11);
    expect(q.totalSheets).toBe(22);
    expect(q.rawPrintFee).toBe(3.3); // 22 * 0.15
    expect(q.bindingFeeTotal).toBe(6); // 3 * 2
    expect(q.subtotal).toBe(9.3);
    expect(q.total).toBe(15.3); // +6 shipping
  });

  it('formats customer quote text cleanly with free shipping reminder', () => {
    const q = calculatePrintQuote({
      inputPages: 120,
      nUp: 2,
      duplex: true,
      copies: 1,
      bindingType: 'staple',
      pricing: DEFAULT_PRICING_CONFIG,
    });
    const text = formatQuoteText(q, {
      fileNames: ['exam.pdf'],
      nUp: 2,
      duplex: true,
      copies: 1,
      bindingType: 'staple',
      freeShippingThreshold: 20,
      shippingEnabled: true,
    });
    expect(text).toContain('PrintCalc × 一毛快印');
    expect(text).toContain('exam.pdf');
    expect(text).toContain('2合1拼版');
    expect(text).toContain('30 张纸');
    expect(text).toContain('零上传云端');
  });
});
