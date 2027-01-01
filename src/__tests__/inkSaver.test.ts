import { describe, expect, it } from 'vitest';
import { DEFAULT_INK_SAVER, processRgbaInkSaver } from '../lib/inkSaver';

describe('processRgbaInkSaver', () => {
  it('handles empty pixel buffer', () => {
    const res = processRgbaInkSaver(new Uint8ClampedArray(0), DEFAULT_INK_SAVER);
    expect(res.pixels.length).toBe(0);
    expect(res.inkReductionPercent).toBe(0);
  });

  it('clips light grey slide background to pure white and reduces ink ratio', () => {
    // 4 pixels: 3 light grey (220,220,220) + 1 dark ink text pixel (20,20,20)
    const input = new Uint8ClampedArray([
      220, 220, 220, 255,
      220, 220, 220, 255,
      220, 220, 220, 255,
      20, 20, 20, 255,
    ]);
    const res = processRgbaInkSaver(input, {
      ...DEFAULT_INK_SAVER,
      whiteClip: 210,
      contrast: 1.35,
      brightness: 10,
    });

    // Light grey background clipped to pure white (255)
    expect(res.pixels[0]).toBe(255);
    expect(res.pixels[1]).toBe(255);
    expect(res.pixels[2]).toBe(255);
    // Dark text remains crisp dark
    expect(res.pixels[12]).toBeLessThan(40);
    // Ink coverage drops significantly
    expect(res.outputInkRatio).toBeLessThan(res.originalInkRatio);
    expect(res.inkReductionPercent).toBeGreaterThanOrEqual(25);
  });

  it('converts pixels strictly to monochrome when pureBw is enabled', () => {
    const input = new Uint8ClampedArray([
      200, 190, 180, 255,
      50, 70, 90, 255,
    ]);
    const res = processRgbaInkSaver(input, {
      ...DEFAULT_INK_SAVER,
      pureBw: true,
      threshold: 160,
    });
    expect(res.pixels[0]).toBe(255);
    expect(res.pixels[4]).toBe(18);
  });

  it('leaves original colors untouched when disabled', () => {
    const input = new Uint8ClampedArray([120, 60, 200, 255]);
    const res = processRgbaInkSaver(input, { ...DEFAULT_INK_SAVER, enabled: false });
    expect(res.pixels[0]).toBe(120);
    expect(res.pixels[1]).toBe(60);
    expect(res.pixels[2]).toBe(200);
    expect(res.inkReductionPercent).toBe(0);
  });
});
