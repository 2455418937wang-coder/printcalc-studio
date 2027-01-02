import { useState } from 'react';
import { Calculator, Check, ChevronDown, ChevronUp, Copy, ExternalLink, Plus, Trash2, Truck } from 'lucide-react';
import { COMMERCE_CONFIG, PRICING_PRESETS } from '../config/commerce';
import { BINDING_OPTIONS, formatMoney, formatQuoteText } from '../lib/pricing';
import type { BindingType, NUpMode, PricingConfig, QuoteResult } from '../types/print';

interface PricingPanelProps {
  pageCount: number;
  hasUploadedFiles: boolean;
  uploadedFileNames: string[];
  nUp: NUpMode;
  duplex: boolean;
  copies: number;
  bindingType: BindingType;
  pricing: PricingConfig;
  quote: QuoteResult;
  onManualPagesChange: (pages: number) => void;
  onNUpChange: (nUp: NUpMode) => void;
  onDuplexChange: (duplex: boolean) => void;
  onCopiesChange: (copies: number) => void;
  onBindingChange: (binding: BindingType) => void;
  onPricingChange: (next: PricingConfig) => void;
}

export function PricingPanel({
  pageCount,
  hasUploadedFiles,
  uploadedFileNames,
  nUp,
  duplex,
  copies,
  bindingType,
  pricing,
  quote,
  onManualPagesChange,
  onNUpChange,
  onDuplexChange,
  onCopiesChange,
  onBindingChange,
  onPricingChange,
}: PricingPanelProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyQuote = async () => {
    const text = formatQuoteText(quote, {
      fileNames: uploadedFileNames,
      nUp,
      duplex,
      copies,
      bindingType,
      freeShippingThreshold: pricing.freeShippingThreshold,
      shippingEnabled: pricing.shippingEnabled,
    });
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const freeShipProgress =
    pricing.shippingEnabled && pricing.freeShippingThreshold > 0
      ? Math.min(100, Math.round((quote.subtotal / pricing.freeShippingThreshold) * 100))
      : 100;

  return (
    <section className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-[#0F766E]" />
          <h2 className="text-sm font-bold text-[#1B1D1F]">黑白打印价格实时核算</h2>
        </div>
        <span className="rounded bg-[#F6F4EE] px-2 py-0.5 text-[11px] font-medium text-[#5B616A]">
          80g 护眼加厚纸
        </span>
      </div>

      {/* Price Hero Summary */}
      <div className="rounded-xl border border-[#CBE4DF] bg-gradient-to-br from-[#E6F4F2] to-[#F3FAF9] p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#0F766E]">预估应付总价</p>
            <div className="mt-0.5 text-3xl font-extrabold tracking-tight text-[#1B1D1F] tabular-nums">
              {formatMoney(quote.total)}
            </div>
          </div>
          <div className="text-right text-xs text-[#5B616A] tabular-nums">
            <div>
              实需用纸 <strong className="text-[#1B1D1F]">{quote.totalSheets}</strong> 张
            </div>
            <div className="mt-0.5">
              共 {quote.inputPages} 页 → {quote.imposedSides} 面/份
            </div>
          </div>
        </div>

        {(quote.savedSheets > 0 || quote.savedMoney > 0) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#CBE4DF] pt-2.5 text-xs">
            <span className="font-medium text-[#0F766E]">
              较原版 1合1 单面立省 <strong>{quote.savedSheets} 张纸</strong>（{quote.paperSavedPercent}%）
            </span>
            {quote.savedMoney > 0 && (
              <span className="rounded-full bg-[#B45309]/10 px-2 py-0.5 font-bold text-[#B45309] tabular-nums">
                省 {formatMoney(quote.savedMoney)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Preset selector */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {PRICING_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() =>
              onPricingChange({
                ...preset.config,
                discountTiers: preset.config.discountTiers.map((t) => ({ ...t })),
              })
            }
            className="rounded-lg border border-[#E4DFD3] bg-[#FBFAF6] px-2.5 py-1 text-[11px] font-medium text-[#5B616A] transition hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Core Controls */}
      <div className="mt-4 space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="mb-1 block font-medium text-[#5B616A]">
              原始总页数{hasUploadedFiles ? '（PDF自动）' : ''}
            </span>
            <input
              type="number"
              min={0}
              max={99999}
              value={pageCount}
              disabled={hasUploadedFiles}
              onChange={(e) => onManualPagesChange(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-[#D8D2C4] bg-white px-2.5 py-1.5 font-semibold text-[#1B1D1F] tabular-nums outline-none focus:border-[#0F766E] disabled:bg-[#F6F4EE] disabled:text-[#5B616A]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block font-medium text-[#5B616A]">打印份数</span>
            <input
              type="number"
              min={1}
              max={999}
              value={copies}
              onChange={(e) => onCopiesChange(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-lg border border-[#D8D2C4] bg-white px-2.5 py-1.5 font-semibold text-[#1B1D1F] tabular-nums outline-none focus:border-[#0F766E]"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onDuplexChange(false)}
            className={`rounded-lg border px-3 py-2 font-semibold transition cursor-pointer ${
              !duplex
                ? 'border-[#0F766E] bg-[#E6F4F2] text-[#0F766E]'
                : 'border-[#E4DFD3] bg-white text-[#5B616A] hover:border-[#C7C0B0]'
            }`}
          >
            单面打印（{formatMoney(pricing.simplexRatePerSide)}/面）
          </button>
          <button
            type="button"
            onClick={() => onDuplexChange(true)}
            className={`rounded-lg border px-3 py-2 font-semibold transition cursor-pointer ${
              duplex
                ? 'border-[#0F766E] bg-[#E6F4F2] text-[#0F766E]'
                : 'border-[#E4DFD3] bg-white text-[#5B616A] hover:border-[#C7C0B0]'
            }`}
          >
            双面打印（更省纸）
          </button>
        </div>

        <div>
          <span className="mb-1 block font-medium text-[#5B616A]">拼版密度（省纸倍增器）</span>
          <div className="grid grid-cols-3 gap-2">
            {([1, 2, 4] as NUpMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onNUpChange(mode)}
                className={`rounded-lg border px-2 py-2 text-center font-semibold transition cursor-pointer ${
                  nUp === mode
                    ? 'border-[#0F766E] bg-[#0F766E] text-white'
                    : 'border-[#E4DFD3] bg-white text-[#1B1D1F] hover:border-[#0F766E]/60'
                }`}
              >
                <div>{mode} 合 1</div>
                <div className={`text-[10px] font-normal ${nUp === mode ? 'text-white/85' : 'text-[#5B616A]'}`}>
                  {mode === 1 ? '原版大小' : mode === 2 ? '省纸 50%' : '省纸 75%'}
                </div>
              </button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="mb-1 block font-medium text-[#5B616A]">装订方式</span>
          <select
            value={bindingType}
            onChange={(e) => onBindingChange(e.target.value as BindingType)}
            className="w-full rounded-lg border border-[#D8D2C4] bg-white px-2.5 py-2 font-medium text-[#1B1D1F] outline-none focus:border-[#0F766E]"
          >
            {BINDING_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
                {opt.feePerCopy > 0 ? `（+${formatMoney(opt.feePerCopy)}/份）` : '（免费）'}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Price Breakdown & Free Shipping Bar */}
      <div className="mt-4 space-y-2 rounded-xl border border-[#EFECE4] bg-[#FBFAF6] p-3 text-xs tabular-nums">
        <div className="flex justify-between text-[#5B616A]">
          <span>打印费</span>
          <span className="font-medium text-[#1B1D1F]">{formatMoney(quote.rawPrintFee)}</span>
        </div>
        {quote.bindingFeeTotal > 0 && (
          <div className="flex justify-between text-[#5B616A]">
            <span>装订费（×{copies} 份）</span>
            <span className="font-medium text-[#1B1D1F]">{formatMoney(quote.bindingFeeTotal)}</span>
          </div>
        )}
        {quote.discountAmount > 0 && quote.appliedDiscount && (
          <div className="flex justify-between text-[#0F766E]">
            <span>满 {quote.appliedDiscount.minAmount} 减 {quote.appliedDiscount.discount}</span>
            <span className="font-semibold">-{formatMoney(quote.discountAmount)}</span>
          </div>
        )}
        {pricing.shippingEnabled && (
          <div className="flex justify-between text-[#5B616A]">
            <span className="inline-flex items-center gap-1">
              <Truck className="h-3.5 w-3.5" />
              快递运费
            </span>
            <span className={quote.freeShipping ? 'font-semibold text-[#0F766E]' : 'font-medium text-[#1B1D1F]'}>
              {quote.freeShipping ? '已包邮 ¥0.00' : formatMoney(quote.shippingFee)}
            </span>
          </div>
        )}

        {pricing.shippingEnabled && pricing.freeShippingThreshold > 0 && quote.inputPages > 0 && (
          <div className="pt-1.5">
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="text-[#5B616A]">
                {quote.freeShipping
                  ? `已达 ¥${pricing.freeShippingThreshold} 包邮门槛`
                  : `再凑 ${formatMoney(quote.remainingForFreeShipping)} 即可免运费`}
              </span>
              <span className="font-semibold text-[#0F766E]">{freeShipProgress}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E4DFD3]">
              <div
                className="h-full rounded-full bg-[#0F766E] transition-all"
                style={{ width: `${freeShipProgress}%` }}
              />
            </div>
          </div>
        )}

        {quote.nextDiscountTier && quote.inputPages > 0 && (
          <p className="text-[11px] text-[#B45309]">
            满减提醒：再加 {formatMoney(quote.nextDiscountTier.remaining)} 可享满{' '}
            {quote.nextDiscountTier.tier.minAmount} 减 {quote.nextDiscountTier.tier.discount}
          </p>
        )}
      </div>

      {/* Copy quote button */}
      <button
        type="button"
        onClick={() => void handleCopyQuote()}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#0F766E] bg-white px-3 py-2 text-xs font-semibold text-[#0F766E] transition hover:bg-[#E6F4F2] cursor-pointer"
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        <span>{copied ? '已复制核算报价单' : '一键复制报价单（可直接发给客服核价）'}</span>
      </button>

      <a
        href={COMMERCE_CONFIG.printServiceXianyuUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0F766E] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#0D655E]"
      >
        <span>直接去闲鱼「一毛快印」发文件下单（80g纸 0.1元/张 · 满20包邮）</span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
      </a>

      {/* Advanced Custom Pricing & Tiers */}
      <button
        type="button"
        onClick={() => setShowAdvanced((v) => !v)}
        className="mt-3 flex w-full items-center justify-between rounded-lg px-1 py-1 text-xs font-medium text-[#5B616A] transition hover:text-[#1B1D1F] cursor-pointer"
      >
        <span>自定义单价、运费与满减梯度</span>
        {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>

      {showAdvanced && (
        <div className="mt-2 space-y-3 rounded-xl border border-[#E4DFD3] bg-[#FBFAF6] p-3 text-xs">
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="mb-1 block text-[#5B616A]">单面单价（元/面）</span>
              <input
                type="number"
                step={0.01}
                min={0}
                value={pricing.simplexRatePerSide}
                onChange={(e) =>
                  onPricingChange({ ...pricing, simplexRatePerSide: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full rounded border border-[#D8D2C4] bg-white px-2 py-1 tabular-nums"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[#5B616A]">双面计价方式</span>
              <select
                value={pricing.duplexBillingMode}
                onChange={(e) =>
                  onPricingChange({
                    ...pricing,
                    duplexBillingMode: e.target.value as 'per_side' | 'per_sheet',
                  })
                }
                className="w-full rounded border border-[#D8D2C4] bg-white px-2 py-1"
              >
                <option value="per_side">按面计价</option>
                <option value="per_sheet">按纸张计价</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[#5B616A]">
                {pricing.duplexBillingMode === 'per_side' ? '双面单价（元/面）' : '双面单价（元/张）'}
              </span>
              <input
                type="number"
                step={0.01}
                min={0}
                value={
                  pricing.duplexBillingMode === 'per_side'
                    ? pricing.duplexRatePerSide
                    : pricing.duplexRatePerSheet
                }
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onPricingChange(
                    pricing.duplexBillingMode === 'per_side'
                      ? { ...pricing, duplexRatePerSide: val }
                      : { ...pricing, duplexRatePerSheet: val }
                  );
                }}
                className="w-full rounded border border-[#D8D2C4] bg-white px-2 py-1 tabular-nums"
              />
            </label>
            <label className="flex items-end gap-2 pb-1">
              <input
                type="checkbox"
                checked={pricing.shippingEnabled}
                onChange={(e) => onPricingChange({ ...pricing, shippingEnabled: e.target.checked })}
              />
              <span className="text-[#1B1D1F]">计算快递运费</span>
            </label>
          </div>

          {pricing.shippingEnabled && (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="mb-1 block text-[#5B616A]">基础运费（元）</span>
                <input
                  type="number"
                  step={0.5}
                  min={0}
                  value={pricing.baseShippingFee}
                  onChange={(e) =>
                    onPricingChange({ ...pricing, baseShippingFee: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full rounded border border-[#D8D2C4] bg-white px-2 py-1 tabular-nums"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[#5B616A]">包邮门槛（元）</span>
                <input
                  type="number"
                  step={1}
                  min={0}
                  value={pricing.freeShippingThreshold}
                  onChange={(e) =>
                    onPricingChange({
                      ...pricing,
                      freeShippingThreshold: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full rounded border border-[#D8D2C4] bg-white px-2 py-1 tabular-nums"
                />
              </label>
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-medium text-[#5B616A]">满减梯度（按打印+装订小计匹配最高档）</span>
              <button
                type="button"
                onClick={() =>
                  onPricingChange({
                    ...pricing,
                    discountTiers: [
                      ...pricing.discountTiers,
                      { id: `t-${Date.now()}`, minAmount: 150, discount: 12, enabled: true },
                    ],
                  })
                }
                className="inline-flex items-center gap-0.5 font-semibold text-[#0F766E] hover:underline cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                添加
              </button>
            </div>

            <div className="space-y-1.5">
              {pricing.discountTiers.map((tier) => (
                <div key={tier.id} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={tier.enabled}
                    onChange={(e) =>
                      onPricingChange({
                        ...pricing,
                        discountTiers: pricing.discountTiers.map((t) =>
                          t.id === tier.id ? { ...t, enabled: e.target.checked } : t
                        ),
                      })
                    }
                  />
                  <span className="text-[#5B616A]">满</span>
                  <input
                    type="number"
                    min={1}
                    value={tier.minAmount}
                    onChange={(e) =>
                      onPricingChange({
                        ...pricing,
                        discountTiers: pricing.discountTiers.map((t) =>
                          t.id === tier.id ? { ...t, minAmount: Math.max(1, Number(e.target.value) || 0) } : t
                        ),
                      })
                    }
                    className="w-16 rounded border border-[#D8D2C4] bg-white px-1.5 py-0.5 tabular-nums"
                  />
                  <span className="text-[#5B616A]">减</span>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={tier.discount}
                    onChange={(e) =>
                      onPricingChange({
                        ...pricing,
                        discountTiers: pricing.discountTiers.map((t) =>
                          t.id === tier.id ? { ...t, discount: Math.max(0, Number(e.target.value) || 0) } : t
                        ),
                      })
                    }
                    className="w-14 rounded border border-[#D8D2C4] bg-white px-1.5 py-0.5 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onPricingChange({
                        ...pricing,
                        discountTiers: pricing.discountTiers.filter((t) => t.id !== tier.id),
                      })
                    }
                    className="ml-auto rounded p-1 text-[#5B616A] hover:text-red-600 cursor-pointer"
                    aria-label="删除梯度"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
