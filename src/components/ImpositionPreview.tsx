import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Contrast, Eye, Layers, Sparkles } from 'lucide-react';
import type { ImpositionOptions, InkSaverSettings, UploadedPdfItem } from '../types/print';
import { computeSheetLayout, getOutputSheetCount } from '../lib/imposition';
import { processRgbaInkSaver } from '../lib/inkSaver';
import { openPdfDocument, renderPdfPageToCanvas } from '../lib/pdfRenderer';

interface ImpositionPreviewProps {
  activeFile: UploadedPdfItem | null;
  options: ImpositionOptions;
  inkSaver: InkSaverSettings;
  isPro: boolean;
  onLoadSample: () => void;
}

type PreviewMode = 'ink-saved' | 'original' | 'compare';

export function ImpositionPreview({
  activeFile,
  options,
  inkSaver,
  isPro,
  onLoadSample,
}: ImpositionPreviewProps) {
  const [sheetIndex, setSheetIndex] = useState(0);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('ink-saved');
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [inkSavedPercent, setInkSavedPercent] = useState<number>(0);
  const sheetCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const compareCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const totalSheets = useMemo(() => {
    if (!activeFile) return 0;
    return getOutputSheetCount(activeFile.pageCount, options.nUp);
  }, [activeFile, options.nUp]);

  useEffect(() => {
    setSheetIndex(0);
  }, [activeFile?.id, options.nUp]);

  useEffect(() => {
    if (sheetIndex >= totalSheets && totalSheets > 0) {
      setSheetIndex(totalSheets - 1);
    }
  }, [sheetIndex, totalSheets]);

  useEffect(() => {
    if (!activeFile) {
      setInkSavedPercent(0);
      setRenderError(null);
      return;
    }

    let cancelled = false;
    let pdfProxy: Awaited<ReturnType<typeof openPdfDocument>> | null = null;

    const renderSheet = async () => {
      setRendering(true);
      setRenderError(null);
      try {
        pdfProxy = await openPdfDocument(activeFile.bytes);
        if (cancelled) return;

        const layout = computeSheetLayout(options, sheetIndex);
        const scale = options.nUp === 2 ? 1.05 : 1.08;
        const canvas = sheetCanvasRef.current;
        if (!canvas) return;

        canvas.width = Math.round(layout.sheetWidth * scale);
        canvas.height = Math.round(layout.sheetHeight * scale);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        // Crisp white A4 sheet
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Visualize binding gutter zone lightly in preview only
        if (options.bindingGutterPt > 0 && layout.gutterSide !== 'none') {
          const gw = options.bindingGutterPt * scale;
          const gx = layout.gutterSide === 'left' ? options.marginPt * scale : canvas.width - options.marginPt * scale - gw;
          ctx.fillStyle = 'rgba(15, 118, 110, 0.08)';
          ctx.fillRect(gx, options.marginPt * scale, gw, canvas.height - options.marginPt * 2 * scale);
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(15, 118, 110, 0.35)';
          ctx.lineWidth = 1;
          const lineX = layout.gutterSide === 'left' ? gx + gw : gx;
          ctx.beginPath();
          ctx.moveTo(lineX, options.marginPt * scale);
          ctx.lineTo(lineX, canvas.height - options.marginPt * scale);
          ctx.stroke();
          ctx.restore();
        }

        const startPage = sheetIndex * options.nUp;
        let totalReduction = 0;
        let renderedCount = 0;
        let firstOrigCanvas: HTMLCanvasElement | null = null;
        let firstSavedCanvas: HTMLCanvasElement | null = null;

        for (let slotIdx = 0; slotIdx < options.nUp; slotIdx++) {
          const pNum = startPage + slotIdx + 1;
          if (pNum > activeFile.pageCount) break;

          const { canvas: rawCanvas } = await renderPdfPageToCanvas(pdfProxy, pNum, options.nUp === 4 ? 0.9 : 1.05);
          if (cancelled) return;

          const rawCtx = rawCanvas.getContext('2d', { willReadFrequently: true });
          if (!rawCtx) continue;
          const imgData = rawCtx.getImageData(0, 0, rawCanvas.width, rawCanvas.height);

          const savedResult = processRgbaInkSaver(imgData.data, { ...inkSaver, enabled: true });
          totalReduction += savedResult.inkReductionPercent;
          renderedCount++;

          const drawCanvas = document.createElement('canvas');
          drawCanvas.width = rawCanvas.width;
          drawCanvas.height = rawCanvas.height;
          const dCtx = drawCanvas.getContext('2d');
          if (!dCtx) continue;

          if (previewMode === 'ink-saved' && inkSaver.enabled) {
            const outImg = dCtx.createImageData(rawCanvas.width, rawCanvas.height);
            outImg.data.set(savedResult.pixels);
            dCtx.putImageData(outImg, 0, 0);
          } else {
            dCtx.drawImage(rawCanvas, 0, 0);
          }

          if (slotIdx === 0) {
            firstOrigCanvas = rawCanvas;
            const sCanvas = document.createElement('canvas');
            sCanvas.width = rawCanvas.width;
            sCanvas.height = rawCanvas.height;
            const sCtx = sCanvas.getContext('2d');
            if (sCtx) {
              const outImg = sCtx.createImageData(rawCanvas.width, rawCanvas.height);
              outImg.data.set(savedResult.pixels);
              sCtx.putImageData(outImg, 0, 0);
              firstSavedCanvas = sCanvas;
            }
          }

          const slot = layout.slots[slotIdx];
          // Convert PDF coords (origin bottom-left) to Canvas coords (origin top-left)
          const sx = slot.x * scale;
          const sw = slot.width * scale;
          const sh = slot.height * scale;
          const sy = canvas.height - (slot.y + slot.height) * scale;

          const fit = Math.min(sw / drawCanvas.width, sh / drawCanvas.height);
          const dw = drawCanvas.width * fit;
          const dh = drawCanvas.height * fit;
          const dx = sx + (sw - dw) / 2;
          const dy = sy + (sh - dh) / 2;

          ctx.drawImage(drawCanvas, dx, dy, dw, dh);

          if (options.drawSlotBorder) {
            ctx.strokeStyle = '#C7CDD4';
            ctx.lineWidth = 1;
            ctx.strokeRect(dx, dy, dw, dh);
          }
        }

        // Draw cut lines
        if (options.drawCutLines && options.nUp >= 2) {
          ctx.save();
          ctx.setLineDash([6, 5]);
          ctx.strokeStyle = '#9BA3AD';
          ctx.lineWidth = 1.2;
          const midX = (layout.slots[0].x + layout.slots[0].width + options.gapPt / 2) * scale;
          ctx.beginPath();
          ctx.moveTo(midX, Math.max(8, options.marginPt) * scale);
          ctx.lineTo(midX, canvas.height - Math.max(8, options.marginPt) * scale);
          ctx.stroke();

          if (options.nUp === 4) {
            const pdfMidY = layout.slots[2].y + layout.slots[2].height + options.gapPt / 2;
            const midY = canvas.height - pdfMidY * scale;
            ctx.beginPath();
            ctx.moveTo(Math.max(8, options.marginPt) * scale, midY);
            ctx.lineTo(canvas.width - Math.max(8, options.marginPt) * scale, midY);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Subtle footer tag preview (free version)
        if (!isPro && options.showFooterTag) {
          ctx.fillStyle = '#8C949E';
          ctx.font = '10px system-ui, sans-serif';
          const tagX = Math.max(18, options.marginPt + (layout.gutterSide === 'left' ? options.bindingGutterPt : 0)) * scale;
          ctx.fillText(
            `PrintCalc (${options.nUp}-up) | Local Privacy PDF Studio  -  Sheet ${sheetIndex + 1}/${totalSheets}`,
            tagX,
            canvas.height - 7 * scale
          );
        }

        // Side-by-side comparison canvas (first page of current sheet)
        if (previewMode === 'compare' && compareCanvasRef.current && firstOrigCanvas && firstSavedCanvas) {
          const cmp = compareCanvasRef.current;
          const pad = 18;
          const labelH = 26;
          cmp.width = firstOrigCanvas.width * 2 + pad * 3;
          cmp.height = firstOrigCanvas.height + pad * 2 + labelH;
          const cCtx = cmp.getContext('2d');
          if (cCtx) {
            cCtx.fillStyle = '#F6F4EE';
            cCtx.fillRect(0, 0, cmp.width, cmp.height);
            cCtx.fillStyle = '#5B616A';
            cCtx.font = 'bold 14px system-ui, sans-serif';
            cCtx.fillText('原稿（灰度前）', pad, pad + 14);
            cCtx.fillStyle = '#0F766E';
            cCtx.fillText('黑白高对比去灰底（省墨后）', pad * 2 + firstOrigCanvas.width, pad + 14);
            cCtx.drawImage(firstOrigCanvas, pad, pad + labelH);
            cCtx.drawImage(firstSavedCanvas, pad * 2 + firstOrigCanvas.width, pad + labelH);
            cCtx.strokeStyle = '#D8D2C4';
            cCtx.strokeRect(pad, pad + labelH, firstOrigCanvas.width, firstOrigCanvas.height);
            cCtx.strokeStyle = '#0F766E';
            cCtx.strokeRect(pad * 2 + firstOrigCanvas.width, pad + labelH, firstSavedCanvas.width, firstSavedCanvas.height);
          }
        }

        setInkSavedPercent(renderedCount > 0 ? Math.round(totalReduction / renderedCount) : 0);
      } catch (err) {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : 'PDF 预览渲染失败，请确认文件未损坏');
        }
      } finally {
        if (!cancelled) setRendering(false);
        if (pdfProxy) {
          void pdfProxy.destroy();
        }
      }
    };

    const timer = window.setTimeout(() => {
      void renderSheet();
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeFile, sheetIndex, options, inkSaver, previewMode, isPro, totalSheets]);

  return (
    <section className="rounded-2xl border border-[#E4DFD3] bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#0F766E]" />
          <h2 className="text-sm font-bold text-[#1B1D1F]">2. 实时 A4 拼版与黑白省墨预览</h2>
          {activeFile && inkSavedPercent > 0 && (
            <span className="rounded-full bg-[#E6F4F2] px-2 py-0.5 text-[11px] font-semibold text-[#0F766E] tabular-nums">
              预估省墨 {inkSavedPercent}%
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[#E4DFD3] bg-[#F6F4EE] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setPreviewMode('ink-saved')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
              previewMode === 'ink-saved' ? 'bg-white text-[#0F766E] shadow-xs' : 'text-[#5B616A] hover:text-[#1B1D1F]'
            }`}
          >
            <Contrast className="h-3 w-3" />
            <span>省墨预览</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('original')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
              previewMode === 'original' ? 'bg-white text-[#1B1D1F] shadow-xs' : 'text-[#5B616A] hover:text-[#1B1D1F]'
            }`}
          >
            <Eye className="h-3 w-3" />
            <span>原稿</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('compare')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
              previewMode === 'compare' ? 'bg-white text-[#0F766E] shadow-xs' : 'text-[#5B616A] hover:text-[#1B1D1F]'
            }`}
          >
            <span>并排对比</span>
          </button>
        </div>
      </div>

      <div className="paper-grid-bg relative flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-[#E4DFD3] p-4 sm:min-h-[430px] sm:p-6">
        {!activeFile ? (
          <div className="max-w-sm text-center">
            <div className="mx-auto mb-3 grid h-16 w-20 grid-cols-2 gap-1 rounded-lg border border-[#D8D2C4] bg-white p-1.5 shadow-sm">
              <div className="rounded-xs bg-[#EFECE4]" />
              <div className="rounded-xs bg-[#E6F4F2]" />
              <div className="rounded-xs bg-[#E6F4F2]" />
              <div className="rounded-xs bg-[#EFECE4]" />
            </div>
            <p className="text-sm font-semibold text-[#1B1D1F]">导入 PDF 后即时预览 2合1 / 4合1 效果</p>
            <p className="mt-1 text-xs leading-relaxed text-[#5B616A]">
              也可以先点击下方加载一份带浅灰底色的 8 页示例讲义，直观体验省纸拼版和去灰底省墨前后差异。
            </p>
            <button
              type="button"
              onClick={onLoadSample}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0D5E58] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>一键体验 8 页示例讲义</span>
            </button>
          </div>
        ) : renderError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {renderError}
          </div>
        ) : (
          <div className="flex w-full flex-col items-center">
            <div className={previewMode === 'compare' ? 'hidden' : 'flex w-full justify-center'}>
              <canvas
                ref={sheetCanvasRef}
                className="sheet-shadow max-h-[460px] w-auto max-w-full rounded-xs bg-white transition-opacity"
                style={{ opacity: rendering ? 0.65 : 1 }}
              />
            </div>

            <div className={previewMode === 'compare' ? 'flex w-full justify-center' : 'hidden'}>
              <canvas
                ref={compareCanvasRef}
                className="sheet-shadow max-h-[460px] w-auto max-w-full rounded-lg bg-[#F6F4EE]"
                style={{ opacity: rendering ? 0.65 : 1 }}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-[#5B616A]">
              <button
                type="button"
                disabled={sheetIndex === 0}
                onClick={() => setSheetIndex((v) => Math.max(0, v - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D8D2C4] bg-white px-2.5 py-1.5 font-medium text-[#1B1D1F] transition hover:bg-[#F6F4EE] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>上一张</span>
              </button>
              <span className="tabular-nums font-medium text-[#1B1D1F]">
                第 {sheetIndex + 1} / {totalSheets} 张 A4
                <span className="ml-1.5 font-normal text-[#5B616A]">
                  （{options.nUp === 2 ? '横向 2合1' : options.nUp === 4 ? '纵向 4合1' : '纵向 1合1'}）
                </span>
              </span>
              <button
                type="button"
                disabled={sheetIndex >= totalSheets - 1}
                onClick={() => setSheetIndex((v) => Math.min(totalSheets - 1, v + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D8D2C4] bg-white px-2.5 py-1.5 font-medium text-[#1B1D1F] transition hover:bg-[#F6F4EE] disabled:opacity-40 cursor-pointer"
              >
                <span>下一张</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
