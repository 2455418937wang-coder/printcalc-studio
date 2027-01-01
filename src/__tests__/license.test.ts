import { describe, expect, it } from 'vitest';
import { normalizeLicenseInput, verifyLicenseKey } from '../lib/license';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function generateTestSignedKey(prefix: 'PRINTCALC-PRO-' | 'MOCARD-PRO-') {
  const pair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );
  const pubJwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const payload = 'v1|pro|TEST001|BATCH-CI';
  const sig = new Uint8Array(
    await crypto.subtle.sign(
      { name: 'ECDSA', hash: { name: 'SHA-256' } },
      pair.privateKey,
      new TextEncoder().encode(payload)
    )
  );
  const key = `${prefix}${toBase64Url(new TextEncoder().encode(payload))}.${toBase64Url(sig)}`;
  return { key, pubJwk };
}

describe('offline license verification', () => {
  it('normalizes whitespace and quotes', () => {
    expect(normalizeLicenseInput('  "PRINTCALC-PRO-abc . def"  ')).toBe('PRINTCALC-PRO-abc.def');
  });

  it('rejects empty and malformed keys', async () => {
    expect((await verifyLicenseKey('')).reason).toBe('empty');
    expect((await verifyLicenseKey('RANDOM-KEY-123')).reason).toBe('format');
    expect((await verifyLicenseKey('PRINTCALC-PRO-onlyonepart')).reason).toBe('format');
  });

  it('verifies valid PRINTCALC-PRO and MOCARD-PRO ecosystem keys', async () => {
    const pc = await generateTestSignedKey('PRINTCALC-PRO-');
    const mc = await generateTestSignedKey('MOCARD-PRO-');

    const resPc = await verifyLicenseKey(pc.key, { printcalc: pc.pubJwk });
    expect(resPc.valid).toBe(true);
    expect(resPc.edition).toBe('printcalc');
    expect(resPc.serial).toBe('TEST001');

    const resMc = await verifyLicenseKey(mc.key, { mocard: mc.pubJwk });
    expect(resMc.valid).toBe(true);
    expect(resMc.edition).toBe('mocard-ecosystem');
    expect(resMc.serial).toBe('TEST001');
  });

  it('rejects tampered signature', async () => {
    const pc = await generateTestSignedKey('PRINTCALC-PRO-');
    const flippedChar = pc.key.endsWith('A') ? 'B' : 'A';
    const tampered = pc.key.slice(0, -1) + flippedChar;
    const res = await verifyLicenseKey(tampered, { printcalc: pc.pubJwk });
    expect(res.valid).toBe(false);
    expect(res.reason).toBe('signature');
  });
});
