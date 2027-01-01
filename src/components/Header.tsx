import { Crown, ShieldCheck } from 'lucide-react';
import { COMMERCE_CONFIG } from '../config/commerce';

interface HeaderProps {
  isPro: boolean;
  onOpenUpgrade: () => void;
  totalPages: number;
}

export function Header({ isPro, onOpenUpgrade, totalPages }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E4DFD3] bg-[#FBF9F5]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-[#F6F4EE] shadow-sm">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              <rect x="3" y="4" width="8" height="7" rx="1.2" fill="currentColor" />
              <rect x="13" y="4" width="8" height="7" rx="1.2" fill="currentColor" fillOpacity="0.78" />
              <rect x="3" y="13" width="8" height="7" rx="1.2" fill="currentColor" fillOpacity="0.78" />
              <rect x="13" y="13" width="8" height="7" rx="1.2" fill="currentColor" fillOpacity="0.58" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-base font-bold tracking-tight text-[#1B1D1F]">
                {COMMERCE_CONFIG.brandName}
              </span>
              <span className="hidden rounded-md bg-[#E6F4F2] px-1.5 py-0.5 text-[11px] font-medium text-[#0F766E] sm:inline-block">
                {COMMERCE_CONFIG.brandSubtitle}
              </span>
            </div>
            <p className="truncate text-xs text-[#5B616A]">
              协同 {COMMERCE_CONFIG.partnerPrintShop} · 浏览器本地免上传
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-[#CBE4DF] bg-[#E6F4F2] px-2.5 py-1 text-xs font-medium text-[#0F766E] md:flex"
            title="所有 PDF 解析、算价、预览与拼版导出均在本地浏览器内存完成"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>100% 本地 · 零上传</span>
          </div>

          {totalPages > 0 && (
            <div className="hidden whitespace-nowrap rounded-full border border-[#E4DFD3] bg-white px-2.5 py-1 text-xs font-medium text-[#5B616A] tabular-nums lg:block">
              当前共 <strong className="text-[#1B1D1F]">{totalPages}</strong> 页
            </div>
          )}

          <button
            type="button"
            onClick={onOpenUpgrade}
            className={
              isPro
                ? 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D9B97E] bg-[#FEF3C7] px-3 py-1.5 text-xs font-semibold text-[#92400E] transition hover:bg-[#FDE68A] cursor-pointer'
                : 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1B1D1F] px-3 py-1.5 text-xs font-semibold text-[#F6F4EE] transition hover:bg-[#0F766E] cursor-pointer'
            }
          >
            <Crown className="h-3.5 w-3.5 shrink-0" />
            <span>{isPro ? 'Pro 已激活' : '升级 Pro 批量版'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
