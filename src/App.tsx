import { useEffect, useMemo, useState } from 'react';
import { ComparisonAndFaq } from './components/ComparisonAndFaq';
import { DropZoneQueue } from './components/DropZoneQueue';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ImpositionPreview } from './components/ImpositionPreview';
import { PricingPanel } from './components/PricingPanel';
import { SettingsExportPanel } from './components/SettingsExportPanel';
import { UpgradeModal } from './components/UpgradeModal';
import { COMMERCE_CONFIG } from './config/commerce';
import { downloadBytes, downloadPdfZip, sanitizeOutputStem } from './lib/exporter';
import {
  generateSamplePdfBytes,
  imposePdfsVector,
  imposeRasterImagesToPdf,
  readPdfPageCount,
} from './lib/imposition';
import { DEFAULT_INK_SAVER, processRgbaInkSaver } from './lib/inkSaver';
import {
  clearStoredLicenseKey,
  loadStoredLicenseKey,
  saveStoredLicenseKey,
  verifyLicenseKey,
  type LicenseVerificationResult,
} from './lib/license';
import { openPdfDocument, renderPdfPageToCanvas } from './lib/pdfRenderer';
import { calculatePrintQuote, DEFAULT_PRICING_CONFIG } from './lib/pricing';
import type {
  BindingType,
  ExportMode,
  ImpositionOptions,
  InkSaverSettings,
  PricingConfig,
  UploadedPdfItem,
} from './types/print';

const PRICING_STORAGE_KEY = 'printcalc_pricing_config_v1';

function loadInitialPricing(): PricingConfig {
  try {
    const raw = localStorage.getItem(PRICING_STORAGE_KEY);
    if (!raw) return DEFAULT_PRICING_CONFIG;
    const parsed = JSON.parse(raw) as Partial<PricingConfig>;
    if (typeof parsed.simplexRatePerSide !== 'number' || !Array.isArray(parsed.discountTiers)) {
      return DEFAULT_PRICING_CONFIG;
    }
    return { ...DEFAULT_PRICING_CONFIG, ...parsed };
  } catch {
    return DEFAULT_PRICING_CONFIG;
  }
}

async function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas 导出 PNG 失败'))), 'image/png');
  });
  return new Uint8Array(await blob.arrayBuffer());
}

export function App() {
  const [files, setFiles] = useState<UploadedPdfItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const [manualPages, setManualPages] = useState<number>(120);
  const [duplex, setDuplex] = useState<boolean>(true);
  const [copies, setCopies] = useState<number>(1);
  const [bindingType, setBindingType] = useState<BindingType>('none');
  const [pricing, setPricing] = useState<PricingConfig>(loadInitialPricing);

  const [imposition, setImposition] = useState<ImpositionOptions>({
    nUp: 2,
    marginPt: 18,
    gapPt: 12,
    bindingGutterPt: 12,
    mirrorBindingGutter: false,
    drawCutLines: true,
    drawSlotBorder: true,
    showFooterTag: true,
  });

  const [inkSaver, setInkSaver] = useState<InkSaverSettings>(DEFAULT_INK_SAVER);
  const [exportMode, setExportMode] = useState<ExportMode>('vector');
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [licenseInfo, setLicenseInfo] = useState<LicenseVerificationResult | null>(null);
  const isPro = Boolean(licenseInfo?.valid);

  // Restore saved license on startup
  useEffect(() => {
    const saved = loadStoredLicenseKey();
    if (!saved) return;
    void verifyLicenseKey(saved).then((res) => {
      if (res.valid) {
        setLicenseInfo(res);
      }
    });
  }, []);

  // Persist custom pricing config
  useEffect(() => {
    try {
      localStorage.setItem(PRICING_STORAGE_KEY, JSON.stringify(pricing));
    } catch {
      // Ignore quota errors
    }
  }, [pricing]);

  const totalUploadedPages = useMemo(
    () => files.reduce((sum, item) => sum + item.pageCount, 0),
    [files]
  );

  const activeFile = useMemo(
    () => files.find((item) => item.id === activeId) ?? files[0] ?? null,
    [files, activeId]
  );

  const effectivePages = files.length > 0 ? totalUploadedPages : manualPages;

  const quote = useMemo(
    () =>
      calculatePrintQuote({
        inputPages: effectivePages,
        nUp: imposition.nUp,
        duplex,
        copies,
        bindingType,
        pricing,
      }),
    [effectivePages, imposition.nUp, duplex, copies, bindingType, pricing]
  );

  const handleFilesSelected = async (selected: FileList | File[]) => {
    setLoadingFiles(true);
    setFileError(null);
    const added: UploadedPdfItem[] = [];
    const errors: string[] = [];

    for (const file of Array.from(selected)) {
      if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
        errors.push(`「${file.name}」不是 PDF 文件，已跳过`);
        continue;
      }
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const pageCount = await readPdfPageCount(bytes);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          size: bytes.byteLength,
          pageCount,
          bytes,
        });
      } catch {
        errors.push(`「${file.name}」解析失败，可能是已加密或损坏的 PDF`);
      }
    }

    if (added.length > 0) {
      setFiles((prev) => [...prev, ...added]);
      setActiveId((prev) => prev ?? added[0].id);
      setExportStatus(`已本地读取 ${added.length} 个 PDF，文件未上传云端。`);
    }
    if (errors.length > 0) {
      setFileError(errors.join('；'));
    }
    setLoadingFiles(false);
  };

  const handleLoadSample = async () => {
    setLoadingFiles(true);
    setFileError(null);
    try {
      const bytes = await generateSamplePdfBytes();
      const sample: UploadedPdfItem = {
        id: `sample-${Date.now()}`,
        name: '考研核心笔记示例（8页）.pdf',
        size: bytes.byteLength,
        pageCount: 8,
        bytes,
        isSample: true,
      };
      setFiles((prev) => [sample, ...prev.filter((f) => !f.isSample)]);
      setActiveId(sample.id);
      setExportStatus('已加载 8 页带浅灰底示例讲义，可切换 2合1 / 4合1 和「并排对比」查看效果。');
    } catch (err) {
      setFileError(err instanceof Error ? err.message : '生成示例 PDF 失败');
    } finally {
      setLoadingFiles(false);
    }
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    setFiles((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const handleRemoveItem = (id: string) => {
    setFiles((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (activeId === id) {
        setActiveId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const buildRasterForPdfList = async (pdfList: Uint8Array[]) => {
    const rendered: Array<{ pngBytes: Uint8Array; width: number; height: number }> = [];
    let processed = 0;

    for (const rawBytes of pdfList) {
      const doc = await openPdfDocument(rawBytes);
      try {
        for (let p = 1; p <= doc.numPages; p++) {
          processed++;
          setExportStatus(`正在执行黑白高对比去灰底处理（第 ${processed} 页）...`);
          const { canvas } = await renderPdfPageToCanvas(doc, p, 1.5);
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const result = processRgbaInkSaver(imgData.data, inkSaver);
            const outImg = ctx.createImageData(canvas.width, canvas.height);
            outImg.data.set(result.pixels);
            ctx.putImageData(outImg, 0, 0);
          }
          const pngBytes = await canvasToPngBytes(canvas);
          rendered.push({ pngBytes, width: canvas.width, height: canvas.height });
        }
      } finally {
        await doc.destroy();
      }
    }
    return rendered;
  };

  const runImpositionExport = async (targetItems: UploadedPdfItem[], outputName: string) => {
    const effectiveOptions: ImpositionOptions = {
      ...imposition,
      mirrorBindingGutter: isPro ? imposition.mirrorBindingGutter : false,
      showFooterTag: !isPro,
    };

    const rawList = targetItems.map((i) => i.bytes);
    if (exportMode === 'ink-saved-raster') {
      const rendered = await buildRasterForPdfList(rawList);
      const { bytes, outputPages } = await imposeRasterImagesToPdf(rendered, effectiveOptions);
      downloadBytes(bytes, outputName);
      return outputPages;
    }

    const { bytes, outputPages } = await imposePdfsVector(rawList, effectiveOptions);
    downloadBytes(bytes, outputName);
    return outputPages;
  };

  const handleExportActive = async () => {
    if (!activeFile) return;

    const freeLimit = COMMERCE_CONFIG.pricing.freeMaxExportPages;
    if (!isPro && (activeFile.pageCount > freeLimit || exportMode === 'ink-saved-raster')) {
      setUpgradeOpen(true);
      return;
    }

    setExporting(true);
    setExportStatus('正在浏览器本地生成拼版 PDF...');
    try {
      const outName = `${sanitizeOutputStem(activeFile.name)}-${imposition.nUp}up${
        exportMode === 'ink-saved-raster' ? '-inksaver' : ''
      }.pdf`;
      const outputPages = await runImpositionExport([activeFile], outName);
      setExportStatus(
        `导出成功！已将 ${activeFile.pageCount} 页拼版为 ${outputPages} 张 A4（${imposition.nUp}合1）。`
      );
    } catch (err) {
      setExportStatus(`导出失败：${err instanceof Error ? err.message : '未知错误'}`);
    } finally {
      setExporting(false);
    }
  };

  const handleExportBatchMerge = async () => {
    if (files.length === 0) return;
    if (!isPro) {
      setUpgradeOpen(true);
      return;
    }
    setExporting(true);
    setExportStatus(`正在本地合并拼版 ${files.length} 个文件...`);
    try {
      const outName = `printcalc-merged-${files.length}files-${imposition.nUp}up.pdf`;
      const outputPages = await runImpositionExport(files, outName);
      setExportStatus(`批量合并完成！共 ${totalUploadedPages} 页 → ${outputPages} 张 A4。`);
    } catch (err) {
      setExportStatus(`批量合并失败：${err instanceof Error ? err.message : '未知错误'}`);
    } finally {
      setExporting(false);
    }
  };

  const handleExportBatchZip = async () => {
    if (files.length === 0) return;
    if (!isPro) {
      setUpgradeOpen(true);
      return;
    }
    setExporting(true);
    setExportStatus(`正在逐个生成拼版 PDF 并打包 ZIP（${files.length} 个文件）...`);
    try {
      const effectiveOptions: ImpositionOptions = {
        ...imposition,
        showFooterTag: false,
      };
      const zipEntries: Array<{ name: string; bytes: Uint8Array }> = [];
      for (const item of files) {
        const stem = sanitizeOutputStem(item.name);
        if (exportMode === 'ink-saved-raster') {
          const rendered = await buildRasterForPdfList([item.bytes]);
          const { bytes } = await imposeRasterImagesToPdf(rendered, effectiveOptions);
          zipEntries.push({ name: `${stem}-${imposition.nUp}up-inksaver.pdf`, bytes });
        } else {
          const { bytes } = await imposePdfsVector([item.bytes], effectiveOptions);
          zipEntries.push({ name: `${stem}-${imposition.nUp}up.pdf`, bytes });
        }
      }
      await downloadPdfZip(zipEntries, `printcalc-batch-${imposition.nUp}up.zip`);
      setExportStatus(`ZIP 打包下载完成（共 ${zipEntries.length} 份拼版 PDF）。`);
    } catch (err) {
      setExportStatus(`ZIP 打包失败：${err instanceof Error ? err.message : '未知错误'}`);
    } finally {
      setExporting(false);
    }
  };

  const handleActivateKey = async (rawKey: string) => {
    const res = await verifyLicenseKey(rawKey);
    if (res.valid) {
      saveStoredLicenseKey(rawKey);
      setLicenseInfo(res);
      setImposition((prev) => ({ ...prev, showFooterTag: false }));
    }
    return res;
  };

  const handleClearLicense = () => {
    clearStoredLicenseKey();
    setLicenseInfo(null);
    setImposition((prev) => ({ ...prev, mirrorBindingGutter: false, showFooterTag: true }));
  };

  return (
    <div className="min-h-screen bg-[#F6F4EE] text-[#1B1D1F]">
      <Header
        isPro={isPro}
        onOpenUpgrade={() => setUpgradeOpen(true)}
        totalPages={effectivePages}
      />

      {/* Compact Editorial Intro Strip */}
      <main className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#1B1D1F] sm:text-2xl">
              PDF 省纸拼版与黑白打印价格核算台
            </h1>
            <p className="mt-1 text-xs text-[#5B616A] sm:text-sm">
              本地读页数算价 · 2合1 / 4合1 省纸拼版 · 黑白高对比去灰底省墨预览 · <strong>文件 100% 不上传云端</strong>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs text-[#5B616A]">
            <span className="rounded-md border border-[#E4DFD3] bg-white px-2.5 py-1 font-medium tabular-nums">
              参考默认：单面 ¥0.10/张 · 满 ¥20 包邮
            </span>
          </div>
        </div>

        {/* Core Two-Column Studio Workspace */}
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7 xl:col-span-8">
            <DropZoneQueue
              items={files}
              activeId={activeFile?.id ?? null}
              loading={loadingFiles}
              error={fileError}
              isPro={isPro}
              onFilesSelected={(list) => void handleFilesSelected(list)}
              onLoadSample={() => void handleLoadSample()}
              onSelectActive={setActiveId}
              onMoveItem={handleMoveItem}
              onRemoveItem={handleRemoveItem}
              onClearAll={() => {
                setFiles([]);
                setActiveId(null);
              }}
            />

            <ImpositionPreview
              activeFile={activeFile}
              options={{ ...imposition, mirrorBindingGutter: isPro ? imposition.mirrorBindingGutter : false }}
              inkSaver={inkSaver}
              isPro={isPro}
              onLoadSample={() => void handleLoadSample()}
            />
          </div>

          <div className="space-y-5 lg:col-span-5 xl:col-span-4">
            <PricingPanel
              pageCount={effectivePages}
              hasUploadedFiles={files.length > 0}
              uploadedFileNames={files.map((f) => f.name)}
              nUp={imposition.nUp}
              duplex={duplex}
              copies={copies}
              bindingType={bindingType}
              pricing={pricing}
              quote={quote}
              onManualPagesChange={setManualPages}
              onNUpChange={(nUp) => setImposition((prev) => ({ ...prev, nUp }))}
              onDuplexChange={setDuplex}
              onCopiesChange={setCopies}
              onBindingChange={setBindingType}
              onPricingChange={setPricing}
            />

            <SettingsExportPanel
              options={{ ...imposition, mirrorBindingGutter: isPro ? imposition.mirrorBindingGutter : false }}
              inkSaver={inkSaver}
              exportMode={exportMode}
              fileCount={files.length}
              activeFilePages={activeFile?.pageCount ?? 0}
              totalPages={totalUploadedPages}
              isPro={isPro}
              exporting={exporting}
              exportStatus={exportStatus}
              onOptionsChange={setImposition}
              onInkSaverChange={setInkSaver}
              onExportModeChange={setExportMode}
              onExportActive={() => void handleExportActive()}
              onExportBatchMerge={() => void handleExportBatchMerge()}
              onExportBatchZip={() => void handleExportBatchZip()}
              onOpenUpgrade={() => setUpgradeOpen(true)}
            />
          </div>
        </div>
      </main>

      <ComparisonAndFaq onOpenUpgrade={() => setUpgradeOpen(true)} />
      <Footer />

      <UpgradeModal
        open={upgradeOpen}
        isPro={isPro}
        licenseInfo={licenseInfo}
        onClose={() => setUpgradeOpen(false)}
        onActivateKey={handleActivateKey}
        onClearLicense={handleClearLicense}
      />
    </div>
  );
}
