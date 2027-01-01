import { MOCARD_PUBLIC_JWK, PRINTCALC_PUBLIC_JWK } from '../config/license-public-keys';

export const LICENSE_STORAGE_KEY = 'printcalc_pro_license_v1';

export type LicenseEdition = 'printcalc' | 'mocard-ecosystem';

export interface LicenseVerificationResult {
  valid: boolean;
  edition?: LicenseEdition;
  serial?: string;
  batch?: string;
  reason?: 'empty' | 'format' | 'signature';
}

function fromBase64Url(input: string): Uint8Array {
  let b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) {
    b64 += '=';
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function normalizeLicenseInput(raw: string): string {
  return raw
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/\s+/g, '');
}

const keyCache = new Map<string, CryptoKey>();

async function importVerifyKey(cacheId: string, jwk: JsonWebKey): Promise<CryptoKey> {
  const existing = keyCache.get(cacheId);
  if (existing && cacheId !== 'custom') return existing;
  const key = await globalThis.crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['verify']
  );
  if (cacheId !== 'custom') {
    keyCache.set(cacheId, key);
  }
  return key;
}

export async function verifyLicenseKey(
  rawKey: string,
  customVerifyJwk?: { printcalc?: JsonWebKey; mocard?: JsonWebKey }
): Promise<LicenseVerificationResult> {
  const key = normalizeLicenseInput(rawKey);
  if (!key) return { valid: false, reason: 'empty' };

  let prefix = '';
  let edition: LicenseEdition;
  let jwk: JsonWebKey;
  let cacheId: string;

  if (key.startsWith('PRINTCALC-PRO-')) {
    prefix = 'PRINTCALC-PRO-';
    edition = 'printcalc';
    jwk = customVerifyJwk?.printcalc ?? PRINTCALC_PUBLIC_JWK;
    cacheId = customVerifyJwk?.printcalc ? 'custom' : 'printcalc';
  } else if (key.startsWith('MOCARD-PRO-')) {
    prefix = 'MOCARD-PRO-';
    edition = 'mocard-ecosystem';
    jwk = customVerifyJwk?.mocard ?? MOCARD_PUBLIC_JWK;
    cacheId = customVerifyJwk?.mocard ? 'custom' : 'mocard';
  } else {
    return { valid: false, reason: 'format' };
  }

  const body = key.slice(prefix.length);
  const parts = body.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, reason: 'format' };
  }

  try {
    const payloadBytes = fromBase64Url(parts[0]);
    const sigBytes = fromBase64Url(parts[1]);
    const payloadStr = new TextDecoder().decode(payloadBytes);
    const segments = payloadStr.split('|');

    if (segments.length !== 4 || segments[0] !== 'v1' || segments[1] !== 'pro') {
      return { valid: false, reason: 'format' };
    }

    const verifyKey = await importVerifyKey(cacheId, jwk);
    const ok = await globalThis.crypto.subtle.verify(
      { name: 'ECDSA', hash: { name: 'SHA-256' } },
      verifyKey,
      sigBytes as BufferSource,
      new TextEncoder().encode(payloadStr)
    );

    if (!ok) {
      return { valid: false, reason: 'signature' };
    }

    return {
      valid: true,
      edition,
      serial: segments[2],
      batch: segments[3],
    };
  } catch {
    return { valid: false, reason: 'format' };
  }
}

export function loadStoredLicenseKey(): string | null {
  try {
    return localStorage.getItem(LICENSE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveStoredLicenseKey(key: string): void {
  try {
    localStorage.setItem(LICENSE_STORAGE_KEY, normalizeLicenseInput(key));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredLicenseKey(): void {
  try {
    localStorage.removeItem(LICENSE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
