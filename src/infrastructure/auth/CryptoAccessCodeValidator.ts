import type { AccessCodeValidator } from '@application/ports/AccessCodeValidator';
import { InvalidConfigurationError } from '@domain/errors/DomainError';
import { constantTimeHexEquals, derivePinHashHex } from './webCrypto';

export type AccessAuthConfig =
  | {
      readonly mode: 'hash';
      readonly hashHex: string;
      readonly salt: string;
      readonly length: number;
    }
  | {
      readonly mode: 'plain';
      readonly code: string;
      readonly length: number;
    };

const FALLBACK_SALT = 'sheandme-local-dev-salt-v1';
const HEX_64_PATTERN = /^[0-9a-f]{64}$/i;
const NUMERIC_CODE_PATTERN = /^\d+$/;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, ms);
  });
}

export class CryptoAccessCodeValidator implements AccessCodeValidator {
  readonly requiredLength: number;
  private cachedExpectedHashPromise: Promise<string> | null = null;

  constructor(
    private readonly authConfig: AccessAuthConfig,
    private readonly minFailureDelayMs: number = 250,
  ) {
    if (authConfig.mode === 'hash') {
      if (!HEX_64_PATTERN.test(authConfig.hashHex) || authConfig.salt.trim().length === 0) {
        throw new InvalidConfigurationError(
          'VITE_ACCESS_CODE_HASH debe ser un hash SHA-256 hexadecimal de 64 caracteres y VITE_ACCESS_CODE_SALT no puede estar vacío.',
        );
      }
      if (!Number.isInteger(authConfig.length) || authConfig.length <= 0) {
        throw new InvalidConfigurationError(
          'VITE_ACCESS_CODE_LENGTH debe ser un número entero positivo.',
        );
      }
      this.requiredLength = authConfig.length;
      return;
    }

    if (!NUMERIC_CODE_PATTERN.test(authConfig.code)) {
      throw new InvalidConfigurationError(
        'El código de acceso configurado debe contener solo dígitos.',
      );
    }
    this.requiredLength = authConfig.code.length;
  }

  private getExpectedHash(): Promise<string> {
    if (this.authConfig.mode === 'hash') {
      return Promise.resolve(this.authConfig.hashHex);
    }
    if (!this.cachedExpectedHashPromise) {
      this.cachedExpectedHashPromise = derivePinHashHex(this.authConfig.code, FALLBACK_SALT);
    }
    return this.cachedExpectedHashPromise;
  }

  private getSalt(): string {
    return this.authConfig.mode === 'hash' ? this.authConfig.salt : FALLBACK_SALT;
  }

  async isValid(candidate: string): Promise<boolean> {
    const startedAt = Date.now();
    if (!NUMERIC_CODE_PATTERN.test(candidate) || candidate.length !== this.requiredLength) {
      return false;
    }

    const [expectedHash, candidateHash] = await Promise.all([
      this.getExpectedHash(),
      derivePinHashHex(candidate, this.getSalt()),
    ]);

    const isMatch = constantTimeHexEquals(expectedHash, candidateHash);
    if (!isMatch && this.minFailureDelayMs > 0) {
      const elapsed = Date.now() - startedAt;
      if (elapsed < this.minFailureDelayMs) {
        await sleep(this.minFailureDelayMs - elapsed);
      }
    }

    return isMatch;
  }
}
