import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import {
  computeSheetLayout,
  generateSamplePdfBytes,
  getOutputSheetCount,
  imposePdfsVector,
  readPdfPageCount,
} from '../lib/imposition';

const BASE_OPTIONS = {
  nUp: 2 as const,
  marginPt: 18,
  gapPt: 12,
  bindingGutterPt: 12,
  mirrorBindingGutter: true,
  drawCutLines: true,
  drawSlotBorder: true,
  showFooterTag: true,
};

describe('imposition engine', () => {
  it('computes output sheets properly for 1/2/4-up', () => {
    expect(getOutputSheetCount(0, 2)).toBe(0);
    expect(getOutputSheetCount(8, 1)).toBe(8);
    expect(getOutputSheetCount(8, 2)).toBe(4);
    expect(getOutputSheetCount(9, 2)).toBe(5);
    expect(getOutputSheetCount(9, 4)).toBe(3);
  });

  it('mirrors binding gutter side between even and odd sheets when enabled', () => {
    const first = computeSheetLayout(BASE_OPTIONS, 0);
    const second = computeSheetLayout(BASE_OPTIONS, 1);
    expect(first.gutterSide).toBe('left');
    expect(second.gutterSide).toBe('right');
    expect(first.slots[0].x).toBeGreaterThan(second.slots[0].x);
  });

  it('generates sample 8-page PDF and imposes into 2-up landscape and 4-up portrait PDFs', async () => {
    const sampleBytes = await generateSamplePdfBytes();
    const count = await readPdfPageCount(sampleBytes);
    expect(count).toBe(8);

    const res2up = await imposePdfsVector([sampleBytes], { ...BASE_OPTIONS, nUp: 2 });
    expect(res2up.inputPages).toBe(8);
    expect(res2up.outputPages).toBe(4);
    const doc2 = await PDFDocument.load(res2up.bytes);
    expect(doc2.getPageCount()).toBe(4);
    const s2 = doc2.getPage(0).getSize();
    expect(s2.width).toBeGreaterThan(s2.height); // landscape A4

    const res4up = await imposePdfsVector([sampleBytes], { ...BASE_OPTIONS, nUp: 4 });
    expect(res4up.outputPages).toBe(2);
    const doc4 = await PDFDocument.load(res4up.bytes);
    expect(doc4.getPageCount()).toBe(2);
    const s4 = doc4.getPage(0).getSize();
    expect(s4.height).toBeGreaterThan(s4.width); // portrait A4
  });

  it('merges multiple PDFs seamlessly in batch imposition', async () => {
    const sampleBytes = await generateSamplePdfBytes();
    const merged = await imposePdfsVector([sampleBytes, sampleBytes], {
      ...BASE_OPTIONS,
      nUp: 4,
      showFooterTag: false,
    });
    expect(merged.inputPages).toBe(16);
    expect(merged.outputPages).toBe(4);
    expect(await readPdfPageCount(merged.bytes)).toBe(4);
  });
});
