import { pbkdf2Sync, randomBytes } from 'node:crypto';

const PBKDF2_ITERATIONS = 100_000;
const KEY_LENGTH_BYTES = 32;
const DIGEST = 'sha256';
const NUMERIC_CODE_PATTERN = /^\d+$/;

const pin = process.argv[2]?.trim() ?? '';
if (!NUMERIC_CODE_PATTERN.test(pin)) {
  console.error('Uso: npm run hash-pin -- <PIN_NUMERICO>');
  process.exit(1);
}

const salt = randomBytes(16).toString('hex');
const hash = pbkdf2Sync(pin, salt, PBKDF2_ITERATIONS, KEY_LENGTH_BYTES, DIGEST).toString('hex');

console.log(`VITE_ACCESS_CODE_HASH=${hash}`);
console.log(`VITE_ACCESS_CODE_SALT=${salt}`);
console.log(`VITE_ACCESS_CODE_LENGTH=${pin.length}`);
