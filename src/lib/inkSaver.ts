import type { InkSaverSettings } from '../types/print';

export const DEFAULT_INK_SAVER: InkSaverSettings = {
  enabled: true,
  whiteClip: 212,
  contrast: 1.35,
  brightness: 12,
  pureBw: false,
  threshold: 168,
};

export interface InkSaverResult {
  pixels: Uint8ClampedArray;
  originalInkRatio: number;
  outputInkRatio: number;
  inkReductionPercent: number;
}

function clampByte(val: number): number {
  if (val < 0) return 0;
  if (val > 255) return 255;
  return Math.round(val);
}

/**
 * Pixel-level grayscale + background white-clipping ink saver engine.
 * Works in both browser and Node unit tests using raw RGBA Uint8ClampedArray.
 */
export function processRgbaInkSaver(
  input: Uint8ClampedArray,
  settings: InkSaverSettings
): InkSaverResult {
  const output = new Uint8ClampedArray(input.length);
  const pixelCount = Math.floor(input.length / 4);

  if (pixelCount === 0) {
    return {
      pixels: output,
      originalInkRatio: 0,
      outputInkRatio: 0,
      inkReductionPercent: 0,
    };
  }

  let origInkSum = 0;
  let outInkSum = 0;

  for (let i = 0; i < input.length; i += 4) {
    const r = input[i];
    const g = input[i + 1];
    const b = input[i + 2];
    const a = input[i + 3];

    // Composite against white paper for accurate ink coverage estimate
    const alpha = a / 255;
    const effR = r * alpha + 255 * (1 - alpha);
    const effG = g * alpha + 255 * (1 - alpha);
    const effB = b * alpha + 255 * (1 - alpha);

    const gray = 0.299 * effR + 0.587 * effG + 0.114 * effB;
    origInkSum += (255 - gray) / 255;

    let finalVal: number;
    if (!settings.enabled) {
      output[i] = Math.round(effR);
      output[i + 1] = Math.round(effG);
      output[i + 2] = Math.round(effB);
      output[i + 3] = 255;
      outInkSum += (255 - gray) / 255;
      continue;
    }

    // Apply brightness & contrast around mid-tone 128
    const adjusted = (gray - 128) * settings.contrast + 128 + settings.brightness;
    if (settings.pureBw) {
      finalVal = adjusted >= settings.threshold ? 255 : 18;
    } else if (adjusted >= settings.whiteClip) {
      // Clip light grey backgrounds to pure white -> 0 toner
      finalVal = 255;
    } else {
      finalVal = clampByte(adjusted);
    }

    output[i] = finalVal;
    output[i + 1] = finalVal;
    output[i + 2] = finalVal;
    output[i + 3] = 255;
    outInkSum += (255 - finalVal) / 255;
  }

  const originalInkRatio = origInkSum / pixelCount;
  const outputInkRatio = outInkSum / pixelCount;
  const inkReductionPercent =
    originalInkRatio > 0.001
      ? Math.max(0, Math.round(((originalInkRatio - outputInkRatio) / originalInkRatio) * 100))
      : 0;

  return {
    pixels: output,
    originalInkRatio,
    outputInkRatio,
    inkReductionPercent,
  };
}
