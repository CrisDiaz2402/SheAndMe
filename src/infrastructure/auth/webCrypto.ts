export const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_BITS = 256;
const encoder = new TextEncoder();

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function getSubtleCrypto(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API no está disponible en este entorno.');
  }
  return subtle;
}

export async function derivePinHashHex(
  pin: string,
  salt: string,
  iterations: number = PBKDF2_ITERATIONS,
): Promise<string> {
  const subtle = getSubtleCrypto();
  const baseKey = await subtle.importKey('raw', encoder.encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const derivedBits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    PBKDF2_BITS,
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

export async function signHmacSha256Hex(secret: string, message: string): Promise<string> {
  const subtle = getSubtleCrypto();
  const hmacKey = await subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await subtle.sign('HMAC', hmacKey, encoder.encode(message));
  return bytesToHex(new Uint8Array(signature));
}

export function constantTimeHexEquals(expected: string, candidate: string): boolean {
  const normalizedExpected = expected.toLowerCase();
  const normalizedCandidate = candidate.toLowerCase();
  if (normalizedExpected.length !== normalizedCandidate.length) {
    return false;
  }
  let mismatch = 0;
  for (let index = 0; index < normalizedExpected.length; index += 1) {
    mismatch |= normalizedExpected.charCodeAt(index) ^ normalizedCandidate.charCodeAt(index);
  }
  return mismatch === 0;
}

export function generateNonceHex(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}
