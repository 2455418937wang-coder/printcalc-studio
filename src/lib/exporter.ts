import JSZip from 'jszip';

export function downloadBytes(bytes: Uint8Array, filename: string, mimeType = 'application/pdf'): void {
  const copy = bytes.slice();
  const blob = new Blob([copy], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadPdfZip(
  items: Array<{ name: string; bytes: Uint8Array }>,
  zipFilename: string
): Promise<void> {
  const zip = new JSZip();
  for (const item of items) {
    zip.file(item.name, item.bytes);
  }
  const blob = await zip.generateAsync({ type: 'uint8array' });
  downloadBytes(blob, zipFilename, 'application/zip');
}

export function sanitizeOutputStem(name: string): string {
  return name.replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'document';
}
