import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import type { ImpositionOptions, NUpMode } from '../types/print';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

export interface SheetLayout {
  sheetWidth: number;
  sheetHeight: number;
  cols: number;
  rows: number;
  slots: Array<{ x: number; y: number; width: number; height: number }>;
  gutterSide: 'left' | 'right' | 'none';
}

export function computeSheetLayout(
  options: Pick<ImpositionOptions, 'nUp' | 'marginPt' | 'gapPt' | 'bindingGutterPt' | 'mirrorBindingGutter'>,
  sheetIndex = 0
): SheetLayout {
  const isLandscape = options.nUp === 2;
  const sheetWidth = isLandscape ? A4_HEIGHT : A4_WIDTH;
  const sheetHeight = isLandscape ? A4_WIDTH : A4_HEIGHT;
  const cols = options.nUp === 1 ? 1 : 2;
  const rows = options.nUp === 4 ? 2 : 1;

  const baseMargin = Math.max(0, options.marginPt);
  const gap = options.nUp === 1 ? 0 : Math.max(0, options.gapPt);
  const gutter = Math.max(0, options.bindingGutterPt);

  const isOddSheet = sheetIndex % 2 === 1;
  const gutterSide: 'left' | 'right' | 'none' =
    gutter <= 0 ? 'none' : options.mirrorBindingGutter && isOddSheet ? 'right' : 'left';

  const leftPad = baseMargin + (gutterSide === 'left' ? gutter : 0);
  const rightPad = baseMargin + (gutterSide === 'right' ? gutter : 0);
  const topPad = baseMargin;
  const bottomPad = baseMargin + (options.nUp >= 1 ? 12 : 0);

  const availW = Math.max(40, sheetWidth - leftPad - rightPad - gap * (cols - 1));
  const availH = Math.max(40, sheetHeight - topPad - bottomPad - gap * (rows - 1));

  const cellW = availW / cols;
  const cellH = availH / rows;

  const slots: Array<{ x: number; y: number; width: number; height: number }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // PDF y=0 is bottom, so row 0 is at the top
      const x = leftPad + c * (cellW + gap);
      const y = bottomPad + (rows - 1 - r) * (cellH + gap);
      slots.push({ x, y, width: cellW, height: cellH });
    }
  }

  return { sheetWidth, sheetHeight, cols, rows, slots, gutterSide };
}

export function getOutputSheetCount(inputPages: number, nUp: NUpMode): number {
  if (inputPages <= 0) return 0;
  return Math.ceil(inputPages / nUp);
}

export async function readPdfPageCount(bytes: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function imposePdfsVector(
  pdfByteList: Uint8Array[],
  options: ImpositionOptions
): Promise<{ bytes: Uint8Array; inputPages: number; outputPages: number }> {
  const outDoc = await PDFDocument.create();
  const font = await outDoc.embedFont(StandardFonts.Helvetica);

  // Merge pages into a normalized intermediate collection via embedPages
  const embeddedPages: Array<{ page: Awaited<ReturnType<PDFDocument['embedPage']>>; width: number; height: number }> = [];

  for (const raw of pdfByteList) {
    const srcDoc = await PDFDocument.load(raw, { ignoreEncryption: true });
    const indices = srcDoc.getPageIndices();
    const pages = await outDoc.embedPages(srcDoc.getPages());
    for (let i = 0; i < indices.length; i++) {
      const srcPage = srcDoc.getPage(indices[i]);
      const { width, height } = srcPage.getSize();
      embeddedPages.push({ page: pages[i], width, height });
    }
  }

  const inputPages = embeddedPages.length;
  const outputPages = getOutputSheetCount(inputPages, options.nUp);

  for (let sheetIdx = 0; sheetIdx < outputPages; sheetIdx++) {
    const layout = computeSheetLayout(options, sheetIdx);
    const outPage = outDoc.addPage([layout.sheetWidth, layout.sheetHeight]);

    // Pure white sheet background
    outPage.drawRectangle({
      x: 0,
      y: 0,
      width: layout.sheetWidth,
      height: layout.sheetHeight,
      color: rgb(1, 1, 1),
    });

    // Subtle cut/fold lines
    if (options.drawCutLines && options.nUp >= 2) {
      const midX = layout.slots[0].x + layout.slots[0].width + options.gapPt / 2;
      outPage.drawLine({
        start: { x: midX, y: Math.max(8, options.marginPt) },
        end: { x: midX, y: layout.sheetHeight - Math.max(8, options.marginPt) },
        thickness: 0.6,
        dashArray: [4, 4],
        color: rgb(0.68, 0.71, 0.74),
      });
      if (options.nUp === 4) {
        const midY = layout.slots[2].y + layout.slots[2].height + options.gapPt / 2;
        outPage.drawLine({
          start: { x: Math.max(8, options.marginPt), y: midY },
          end: { x: layout.sheetWidth - Math.max(8, options.marginPt), y: midY },
          thickness: 0.6,
          dashArray: [4, 4],
          color: rgb(0.68, 0.71, 0.74),
        });
      }
    }

    for (let slotIdx = 0; slotIdx < options.nUp; slotIdx++) {
      const srcIdx = sheetIdx * options.nUp + slotIdx;
      if (srcIdx >= inputPages) break;

      const slot = layout.slots[slotIdx];
      const item = embeddedPages[srcIdx];

      const scale = Math.min(slot.width / item.width, slot.height / item.height);
      const drawW = item.width * scale;
      const drawH = item.height * scale;
      const drawX = slot.x + (slot.width - drawW) / 2;
      const drawY = slot.y + (slot.height - drawH) / 2;

      outPage.drawPage(item.page, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
      });

      if (options.drawSlotBorder) {
        outPage.drawRectangle({
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH,
          borderColor: rgb(0.78, 0.8, 0.82),
          borderWidth: 0.5,
        });
      }
    }

    if (options.showFooterTag) {
      outPage.drawText(
        `PrintCalc (${options.nUp}-up) | Local Privacy PDF Studio  -  Sheet ${sheetIdx + 1}/${outputPages}`,
        {
          x: Math.max(18, options.marginPt + (layout.gutterSide === 'left' ? options.bindingGutterPt : 0)),
          y: 8,
          size: 6.5,
          font,
          color: rgb(0.55, 0.58, 0.62),
        }
      );
    }
  }

  outDoc.setTitle('PrintCalc Imposed PDF');
  outDoc.setCreator('PrintCalc Studio (100% Client-Side)');
  const bytes = await outDoc.save();
  return { bytes, inputPages, outputPages };
}

export async function imposeRasterImagesToPdf(
  pageImages: Array<{ pngBytes: Uint8Array; width: number; height: number }>,
  options: ImpositionOptions
): Promise<{ bytes: Uint8Array; inputPages: number; outputPages: number }> {
  const outDoc = await PDFDocument.create();
  const font = await outDoc.embedFont(StandardFonts.Helvetica);

  const inputPages = pageImages.length;
  const outputPages = getOutputSheetCount(inputPages, options.nUp);

  for (let sheetIdx = 0; sheetIdx < outputPages; sheetIdx++) {
    const layout = computeSheetLayout(options, sheetIdx);
    const outPage = outDoc.addPage([layout.sheetWidth, layout.sheetHeight]);

    outPage.drawRectangle({
      x: 0,
      y: 0,
      width: layout.sheetWidth,
      height: layout.sheetHeight,
      color: rgb(1, 1, 1),
    });

    if (options.drawCutLines && options.nUp >= 2) {
      const midX = layout.slots[0].x + layout.slots[0].width + options.gapPt / 2;
      outPage.drawLine({
        start: { x: midX, y: Math.max(8, options.marginPt) },
        end: { x: midX, y: layout.sheetHeight - Math.max(8, options.marginPt) },
        thickness: 0.6,
        dashArray: [4, 4],
        color: rgb(0.68, 0.71, 0.74),
      });
      if (options.nUp === 4) {
        const midY = layout.slots[2].y + layout.slots[2].height + options.gapPt / 2;
        outPage.drawLine({
          start: { x: Math.max(8, options.marginPt), y: midY },
          end: { x: layout.sheetWidth - Math.max(8, options.marginPt), y: midY },
          thickness: 0.6,
          dashArray: [4, 4],
          color: rgb(0.68, 0.71, 0.74),
        });
      }
    }

    for (let slotIdx = 0; slotIdx < options.nUp; slotIdx++) {
      const srcIdx = sheetIdx * options.nUp + slotIdx;
      if (srcIdx >= inputPages) break;
      const slot = layout.slots[slotIdx];
      const imgItem = pageImages[srcIdx];
      const embedded = await outDoc.embedPng(imgItem.pngBytes);

      const scale = Math.min(slot.width / imgItem.width, slot.height / imgItem.height);
      const drawW = imgItem.width * scale;
      const drawH = imgItem.height * scale;
      const drawX = slot.x + (slot.width - drawW) / 2;
      const drawY = slot.y + (slot.height - drawH) / 2;

      outPage.drawImage(embedded, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
      });

      if (options.drawSlotBorder) {
        outPage.drawRectangle({
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH,
          borderColor: rgb(0.78, 0.8, 0.82),
          borderWidth: 0.5,
        });
      }
    }

    if (options.showFooterTag) {
      outPage.drawText(
        `PrintCalc Ink-Saver (${options.nUp}-up) | Sheet ${sheetIdx + 1}/${outputPages}`,
        {
          x: Math.max(18, options.marginPt + (layout.gutterSide === 'left' ? options.bindingGutterPt : 0)),
          y: 8,
          size: 6.5,
          font,
          color: rgb(0.55, 0.58, 0.62),
        }
      );
    }
  }

  outDoc.setTitle('PrintCalc Ink-Saved Imposed PDF');
  outDoc.setCreator('PrintCalc Studio (100% Client-Side)');
  const bytes = await outDoc.save();
  return { bytes, inputPages, outputPages };
}

/**
 * Generates an 8-page study handout sample PDF directly in memory.
 * Includes tinted slide-style boxes so the B&W ink-saver engine visibly demonstrates toner savings.
 */
export async function generateSamplePdfBytes(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  const topics = [
    { title: 'Chapter 01: Core Exam Outline', tag: 'FOUNDATION', bars: [72, 90, 58, 84] },
    { title: 'Chapter 02: Probability Models', tag: 'FORMULAS', bars: [64, 48, 92, 70] },
    { title: 'Chapter 03: Linear Algebra Notes', tag: 'VECTORS', bars: [86, 76, 62, 54] },
    { title: 'Chapter 04: Calculus Review Sheet', tag: 'PRACTICE', bars: [52, 88, 79, 95] },
    { title: 'Chapter 05: Data Structures Summary', tag: 'TREES', bars: [91, 67, 73, 45] },
    { title: 'Chapter 06: Network Protocols Map', tag: 'TCP/IP', bars: [60, 82, 68, 88] },
    { title: 'Chapter 07: Reading Strategy Tips', tag: 'NOTES', bars: [74, 59, 85, 63] },
    { title: 'Chapter 08: Mock Test Answer Key', tag: 'REVIEW', bars: [80, 92, 71, 66] },
  ];

  for (let i = 0; i < topics.length; i++) {
    const t = topics[i];
    const page = doc.addPage([A4_WIDTH, A4_HEIGHT]);

    // Light grey tinted background simulating a toner-heavy lecture slide PDF
    page.drawRectangle({
      x: 0,
      y: 0,
      width: A4_WIDTH,
      height: A4_HEIGHT,
      color: rgb(0.92, 0.93, 0.95),
    });

    // Header banner (high-ink block that clearly shows ink-saver effect)
    page.drawRectangle({
      x: 42,
      y: A4_HEIGHT - 140,
      width: A4_WIDTH - 84,
      height: 92,
      color: rgb(0.11, 0.36, 0.35),
    });

    page.drawText(`PRINTCALC SAMPLE  /  ${t.tag}`, {
      x: 64,
      y: A4_HEIGHT - 78,
      size: 11,
      font: bold,
      color: rgb(0.84, 0.95, 0.93),
    });
    page.drawText(t.title, {
      x: 64,
      y: A4_HEIGHT - 114,
      size: 23,
      font: bold,
      color: rgb(1, 1, 1),
    });

    // White content card
    page.drawRectangle({
      x: 42,
      y: 160,
      width: A4_WIDTH - 84,
      height: A4_HEIGHT - 320,
      color: rgb(0.97, 0.97, 0.98),
      borderColor: rgb(0.75, 0.78, 0.82),
      borderWidth: 1,
    });

    page.drawText('Key Takeaways & Printable Study Checklist', {
      x: 64,
      y: A4_HEIGHT - 205,
      size: 15,
      font: bold,
      color: rgb(0.12, 0.14, 0.16),
    });

    const bullets = [
      `1. Review concept card #${i + 1}A and highlight high-frequency keywords.`,
      `2. Compare 1-up simplex vs 2-up/4-up duplex paper usage before printing.`,
      `3. Enable background white-clipping to avoid wasting grey toner on slides.`,
      `4. Leave 18pt inner binding gutter if stapling or glue-binding double-sided.`,
      `5. Solve practice items ${i * 5 + 1}-${i * 5 + 5} without checking the answer key first.`,
    ];

    let y = A4_HEIGHT - 245;
    for (const line of bullets) {
      page.drawText(line, {
        x: 64,
        y,
        size: 12,
        font: regular,
        color: rgb(0.22, 0.25, 0.29),
      });
      y -= 30;
    }

    // Mini bar chart graphic (verifies crisp vector scaling in 2-up/4-up)
    page.drawText('Topic Weight Breakdown (%)', {
      x: 64,
      y: 380,
      size: 13,
      font: bold,
      color: rgb(0.12, 0.14, 0.16),
    });
    const labels = ['Concept', 'Formula', 'Case', 'Mock'];
    t.bars.forEach((val, idx) => {
      const bx = 74 + idx * 116;
      const bh = val * 1.4;
      page.drawRectangle({
        x: bx,
        y: 222,
        width: 68,
        height: bh,
        color: idx % 2 === 0 ? rgb(0.15, 0.48, 0.45) : rgb(0.32, 0.42, 0.56),
      });
      page.drawText(`${val}%`, {
        x: bx + 20,
        y: 228 + bh,
        size: 10,
        font: bold,
        color: rgb(0.15, 0.17, 0.2),
      });
      page.drawText(labels[idx], {
        x: bx + 12,
        y: 204,
        size: 10,
        font: regular,
        color: rgb(0.35, 0.39, 0.43),
      });
    });

    // Footer bar
    page.drawRectangle({
      x: 42,
      y: 72,
      width: A4_WIDTH - 84,
      height: 54,
      color: rgb(0.86, 0.88, 0.9),
    });
    page.drawText('80g Eye-Care Paper  |  Local Browser Imposition Demo', {
      x: 64,
      y: 95,
      size: 11,
      font: regular,
      color: rgb(0.25, 0.28, 0.32),
    });
    page.drawText(`Page ${i + 1} / ${topics.length}`, {
      x: A4_WIDTH - 130,
      y: 95,
      size: 12,
      font: bold,
      color: rgb(0.08, 0.36, 0.34),
    });
  }

  return doc.save();
}
