import type { AuthSessionRepository } from '@application/ports/AuthSessionRepository';
import { isSessionValid, type AuthSession } from '@domain/entities/AuthSession';
import { constantTimeHexEquals, generateNonceHex, signHmacSha256Hex } from './webCrypto';

type StoragePort = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

interface SignedSessionEnvelope {
  readonly payload: AuthSession;
  readonly signature: string;
}

export interface SignedSessionOptions {
  readonly storageKey: string;
  readonly signingSeed: string;
  readonly ttlMs: number;
  readonly idleTimeoutMs: number;
  readonly touchIntervalMs?: number;
  readonly storage?: StoragePort;
  readonly legacyLocalStorage?: StoragePort;
}

const DEFAULT_TOUCH_INTERVAL_MS = 15_000;
const LEGACY_KEYS = ['isAuthenticated', 'sheandme_authenticated'] as const;

function resolveSessionStorage(): StoragePort | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function resolveLegacyStorage(): StoragePort | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAuthSession(value: unknown): value is AuthSession {
  return (
    isRecord(value) &&
    typeof value.issuedAt === 'number' &&
    Number.isFinite(value.issuedAt) &&
    typeof value.expiresAt === 'number' &&
    Number.isFinite(value.expiresAt) &&
    typeof value.lastActivityAt === 'number' &&
    Number.isFinite(value.lastActivityAt) &&
    typeof value.nonce === 'string' &&
    value.nonce.length >= 16
  );
}

function isSignedEnvelope(value: unknown): value is SignedSessionEnvelope {
  return (
    isRecord(value) &&
    isAuthSession(value.payload) &&
    typeof value.signature === 'string' &&
    value.signature.length === 64
  );
}

function serializePayload(payload: AuthSession): string {
  return `${payload.issuedAt}:${payload.expiresAt}:${payload.lastActivityAt}:${payload.nonce}`;
}

export class SignedSessionRepository implements AuthSessionRepository {
  private readonly storage: StoragePort | null;
  private readonly legacyLocalStorage: StoragePort | null;
  private readonly touchIntervalMs: number;

  constructor(private readonly options: SignedSessionOptions) {
    this.storage = options.storage ?? resolveSessionStorage();
    this.legacyLocalStorage = options.legacyLocalStorage ?? resolveLegacyStorage();
    this.touchIntervalMs = options.touchIntervalMs ?? DEFAULT_TOUCH_INTERVAL_MS;
  }

  private async readVerifiedSession(now: number): Promise<AuthSession | null> {
    if (!this.storage) {
      return null;
    }

    let raw: string | null;
    try {
      raw = this.storage.getItem(this.options.storageKey);
    } catch {
      return null;
    }

    if (!raw) {
      return null;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      this.clearSession();
      return null;
    }

    if (!isSignedEnvelope(parsed)) {
      this.clearSession();
      return null;
    }

    const expectedSignature = await signHmacSha256Hex(
      this.options.signingSeed,
      serializePayload(parsed.payload),
    );
    if (!constantTimeHexEquals(expectedSignature, parsed.signature)) {
      this.clearSession();
      return null;
    }

    if (!isSessionValid(parsed.payload, now, this.options.idleTimeoutMs)) {
      this.clearSession();
      return null;
    }

    return parsed.payload;
  }

  private async persistSession(payload: AuthSession): Promise<void> {
    if (!this.storage) {
      return;
    }
    const signature = await signHmacSha256Hex(
      this.options.signingSeed,
      serializePayload(payload),
    );
    const envelope: SignedSessionEnvelope = { payload, signature };
    try {
      this.storage.setItem(this.options.storageKey, JSON.stringify(envelope));
    } catch {
      // Ignore storage write errors in restricted browsing modes.
    }
  }

  async isAuthenticated(now: number = Date.now()): Promise<boolean> {
    const session = await this.readVerifiedSession(now);
    return session !== null;
  }

  async markAuthenticated(now: number = Date.now()): Promise<void> {
    const payload: AuthSession = {
      issuedAt: now,
      lastActivityAt: now,
      expiresAt: now + this.options.ttlMs,
      nonce: generateNonceHex(),
    };
    await this.persistSession(payload);
  }

  async touchSession(now: number = Date.now()): Promise<void> {
    const current = await this.readVerifiedSession(now);
    if (!current) {
      return;
    }
    if (now - current.lastActivityAt < this.touchIntervalMs) {
      return;
    }
    const nextPayload: AuthSession = {
      ...current,
      lastActivityAt: Math.min(now, current.expiresAt),
    };
    await this.persistSession(nextPayload);
  }

  clearSession(): void {
    if (this.storage) {
      try {
        this.storage.removeItem(this.options.storageKey);
      } catch {
        // Ignore storage removal errors in restricted browsing modes.
      }
    }

    if (this.legacyLocalStorage) {
      const keysToClear = new Set<string>([...LEGACY_KEYS, this.options.storageKey]);
      for (const key of keysToClear) {
        try {
          this.legacyLocalStorage.removeItem(key);
        } catch {
          // Ignore storage removal errors in restricted browsing modes.
        }
      }
    }
  }
}
