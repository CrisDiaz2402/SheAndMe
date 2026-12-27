import { describe, expect, it } from 'vitest';
import { CryptoAccessCodeValidator } from './CryptoAccessCodeValidator';
import { derivePinHashHex } from './webCrypto';

describe('CryptoAccessCodeValidator', () => {
  it('validates a PIN against its salted PBKDF2-SHA-256 hash', async () => {
    const salt = '0123456789abcdef0123456789abcdef';
    const hashHex = await derivePinHashHex('13579246', salt);
    const validator = new CryptoAccessCodeValidator(
      { mode: 'hash', hashHex, salt, length: 8 },
      0,
    );

    expect(validator.requiredLength).toBe(8);
    expect(await validator.isValid('13579246')).toBe(true);
    expect(await validator.isValid('13579247')).toBe(false);
    expect(await validator.isValid('1234')).toBe(false);
    expect(await validator.isValid('abcdefgh')).toBe(false);
  });

  it('validates a PIN in local plain fallback mode', async () => {
    const validator = new CryptoAccessCodeValidator(
      { mode: 'plain', code: '2468', length: 4 },
      0,
    );

    expect(await validator.isValid('2468')).toBe(true);
    expect(await validator.isValid('0000')).toBe(false);
  });
});
