import { Crown, Download, FileArchive, Lock, SlidersHorizontal } from 'lucide-react';
import { COMMERCE_CONFIG } from '../config/commerce';
import type { ExportMode, ImpositionOptions, InkSaverSettings, NUpMode } from '../types/print';

interface SettingsExportPanelProps {
  options: ImpositionOptions;
  inkSaver: InkSaverSettings;
  exportMode: ExportMode;
  fileCount: number;
  activeFilePages: number;
  totalPages: number;
  isPro: boolean;
  exporting: boolean;
  exportStatus: string | null;
  onOptionsChange: (next: ImpositionOptions) => void;
  onInkSaverChange: (next: InkSaverSettings) => void;
  onExportModeChange: (mode: ExportMode) => void;
  onExportActive: () => void;
  onExportBatchMerge: () => void;
  onExportBatchZip: () => void;
  onOpenUpgrade: () => void;
}

export function SettingsExportPanel({
  options,
  inkSaver,
  exportMode,
  fileCount,
  activeFilePages,
  totalPages,
  isPro,
  exporting,
  exportStatus,
  onOptionsChange,
  onInkSaverChange,
  onExportModeChange,
  onExportActive,
  onExportBatchMerge,
  onExportBatchZip,
  onOpenUpgrade,
}: SettingsExportPanelProps) {
  const freePageLimit = COMMERCE_CONFIG.pricing.freeMaxExportPages;
  const activeExceedsFree = !isPro && activeFilePages > freePageLimit;

  return (
    <section className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <SlidersHorizontal className="h-4 w-4 text-[#0F766E]" />
        <h2 className="text-sm font-bold text-[#1B1D1F]">3. 拼版参数与去灰底省墨导出</h2>
      </div>

      {/* Layout Options */}
      <div className="space-y-3 text-xs">
        <div>
          <span className="mb-1 block font-medium text-[#5B616A]">A4 拼版模式</span>
          <div className="grid grid-cols-3 gap-2">
            {([1, 2, 4] as NUpMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onOptionsChange({ ...options, nUp: mode })}
                className={`rounded-lg border px-2 py-1.5 font-semibold transition cursor-pointer ${
                  options.nUp === mode
                    ? 'border-[#0F766E] bg-[#E6F4F2] text-[#0F766E]'
                    : 'border-[#E4DFD3] bg-white text-[#5B616A] hover:text-[#1B1D1F]'
                }`}
              >
                {mode === 1 ? '1合1 竖版' : mode === 2 ? '2合1 横版' : '4合1 竖版'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <div className="mb-1 flex justify-between text-[#5B616A]">
              <span>页边距</span>
              <span className="tabular-nums font-medium text-[#1B1D1F]">{options.marginPt} pt</span>
            </div>
            <input
              type="range"
              min={8}
              max={42}
              value={options.marginPt}
              onChange={(e) => onOptionsChange({ ...options, marginPt: Number(e.target.value) })}
              className="w-full"
            />
          </label>
          <label className="block">
            <div className="mb-1 flex justify-between text-[#5B616A]">
              <span>装订线留白</span>
              <span className="tabular-nums font-medium text-[#1B1D1F]">{options.bindingGutterPt} pt</span>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              value={options.bindingGutterPt}
              onChange={(e) => onOptionsChange({ ...options, bindingGutterPt: Number(e.target.value) })}
              className="w-full"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-[#EFECE4] bg-[#FBFAF6] px-2.5 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={options.drawCutLines}
              onChange={(e) => onOptionsChange({ ...options, drawCutLines: e.target.checked })}
            />
            <span className="text-[#1B1D1F]">裁切虚线</span>
          </label>
          <label className="flex items-center gap-2 rounded-lg border border-[#EFECE4] bg-[#FBFAF6] px-2.5 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={options.drawSlotBorder}
              onChange={(e) => onOptionsChange({ ...options, drawSlotBorder: e.target.checked })}
            />
            <span className="text-[#1B1D1F]">单页细框线</span>
          </label>
        </div>

        <label className="flex items-center justify-between gap-2 rounded-lg border border-[#EFECE4] bg-[#FBFAF6] px-2.5 py-2 cursor-pointer">
          <span className="flex items-center gap-2 text-[#1B1D1F]">
            <input
              type="checkbox"
              checked={options.mirrorBindingGutter}
              onChange={(e) => {
                if (!isPro && e.target.checked) {
                  onOpenUpgrade();
                  return;
                }
                onOptionsChange({ ...options, mirrorBindingGutter: e.target.checked });
              }}
            />
            <span>双面奇偶页装订线镜像</span>
          </span>
          {!isPro && (
            <span className="inline-flex items-center gap-0.5 rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold text-[#92400E]">
              <Crown className="h-2.5 w-2.5" />
              Pro
            </span>
          )}
        </label>
      </div>

      {/* Ink Saver Engine */}
      <div className="mt-4 space-y-2.5 rounded-xl border border-[#EFECE4] bg-[#FBFAF6] p-3 text-xs">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 font-semibold text-[#1B1D1F] cursor-pointer">
            <input
              type="checkbox"
              checked={inkSaver.enabled}
              onChange={(e) => onInkSaverChange({ ...inkSaver, enabled: e.target.checked })}
            />
            <span>黑白高对比去灰底（省墨预览）</span>
          </label>
          <label className="flex items-center gap-1.5 text-[11px] text-[#5B616A] cursor-pointer">
            <input
              type="checkbox"
              checked={inkSaver.pureBw}
              disabled={!inkSaver.enabled}
              onChange={(e) => onInkSaverChange({ ...inkSaver, pureBw: e.target.checked })}
            />
            <span>纯黑白锐利</span>
          </label>
        </div>

        <label className="block">
          <div className="mb-0.5 flex justify-between text-[#5B616A]">
            <span>去灰底白点阈值（越低越省墨）</span>
            <span className="tabular-nums font-medium text-[#1B1D1F]">{inkSaver.whiteClip}</span>
          </div>
          <input
            type="range"
            min={140}
            max={250}
            disabled={!inkSaver.enabled || inkSaver.pureBw}
            value={inkSaver.whiteClip}
            onChange={(e) => onInkSaverChange({ ...inkSaver, whiteClip: Number(e.target.value) })}
            className="w-full"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <div className="mb-0.5 flex justify-between text-[#5B616A]">
              <span>对比度</span>
              <span className="tabular-nums font-medium text-[#1B1D1F]">{inkSaver.contrast.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.9}
              max={2.2}
              step={0.05}
              disabled={!inkSaver.enabled}
              value={inkSaver.contrast}
              onChange={(e) => onInkSaverChange({ ...inkSaver, contrast: Number(e.target.value) })}
              className="w-full"
            />
          </label>
          <label className="block">
            <div className="mb-0.5 flex justify-between text-[#5B616A]">
              <span>亮度提亮</span>
              <span className="tabular-nums font-medium text-[#1B1D1F]">
                {inkSaver.brightness > 0 ? `+${inkSaver.brightness}` : inkSaver.brightness}
              </span>
            </div>
            <input
              type="range"
              min={-25}
              max={40}
              disabled={!inkSaver.enabled}
              value={inkSaver.brightness}
              onChange={(e) => onInkSaverChange({ ...inkSaver, brightness: Number(e.target.value) })}
              className="w-full"
            />
          </label>
        </div>
      </div>

      {/* Export Engine */}
      <div className="mt-4 space-y-2.5 text-xs">
        <span className="block font-medium text-[#5B616A]">导出格式模式</span>
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => onExportModeChange('vector')}
            className={`rounded-lg border px-3 py-2 text-left transition cursor-pointer ${
              exportMode === 'vector'
                ? 'border-[#0F766E] bg-[#E6F4F2]'
                : 'border-[#E4DFD3] bg-white hover:border-[#0F766E]/50'
            }`}
          >
            <div className="font-semibold text-[#1B1D1F]">矢量无损拼版 PDF（免费可用）</div>
            <div className="text-[11px] text-[#5B616A]">保留文字与公式锐度，体积小、导出快（免费版单文件 {freePageLimit} 页内）</div>
          </button>
          <button
            type="button"
            onClick={() => onExportModeChange('ink-saved-raster')}
            className={`rounded-lg border px-3 py-2 text-left transition cursor-pointer ${
              exportMode === 'ink-saved-raster'
                ? 'border-[#0F766E] bg-[#E6F4F2]'
                : 'border-[#E4DFD3] bg-white hover:border-[#0F766E]/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#1B1D1F]">黑白去灰底省墨 PDF</span>
              {!isPro && (
                <span className="inline-flex items-center gap-0.5 rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold text-[#92400E]">
                  <Crown className="h-2.5 w-2.5" />
                  Pro
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#5B616A]">将省墨滤镜直接写入 PDF 像素，PPT/扫描件打印显著省碳粉</div>
          </button>
        </div>

        <button
          type="button"
          disabled={exporting || fileCount === 0}
          onClick={onExportActive}
          className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#0D5E58] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          {activeExceedsFree || (!isPro && exportMode === 'ink-saved-raster') ? (
            <Lock className="h-4 w-4" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span>
            {exporting
              ? '正在本地生成 PDF...'
              : activeExceedsFree
                ? `解锁 Pro 导出 ${activeFilePages} 页大文件`
                : !isPro && exportMode === 'ink-saved-raster'
                  ? '解锁 Pro 导出省墨烘焙 PDF'
                  : '导出当前拼版 PDF'}
          </span>
        </button>

        {fileCount > 1 && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={onExportBatchMerge}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#D8D2C4] bg-white px-2.5 py-2 font-semibold text-[#1B1D1F] transition hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer"
            >
              {!isPro && <Crown className="h-3.5 w-3.5 text-[#B45309]" />}
              <span>合并全部（{totalPages} 页）</span>
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={onExportBatchZip}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#D8D2C4] bg-white px-2.5 py-2 font-semibold text-[#1B1D1F] transition hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer"
            >
              {!isPro ? <Crown className="h-3.5 w-3.5 text-[#B45309]" /> : <FileArchive className="h-3.5 w-3.5" />}
              <span>打包批量 ZIP</span>
            </button>
          </div>
        )}

        {exportStatus && (
          <div className="rounded-lg border border-[#CBE4DF] bg-[#E6F4F2] px-3 py-2 text-[11px] font-medium text-[#0F766E]">
            {exportStatus}
          </div>
        )}
      </div>
    </section>
  );
}
