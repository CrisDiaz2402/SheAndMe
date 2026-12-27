import { describe, expect, it } from 'vitest';
import { SignedSessionRepository } from './SignedSessionRepository';

class MemoryStorage {
  private readonly store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }
}

function createRepository(storage: MemoryStorage, legacyStorage: MemoryStorage) {
  return new SignedSessionRepository({
    storageKey: 'sheandme_test_session',
    signingSeed: 'secret-seed-for-tests',
    ttlMs: 30_000,
    idleTimeoutMs: 10_000,
    touchIntervalMs: 1_000,
    storage,
    legacyLocalStorage: legacyStorage,
  });
}

describe('SignedSessionRepository', () => {
  it('accepts a valid HMAC-signed session and rejects it after idle or TTL expiry', async () => {
    const storage = new MemoryStorage();
    const legacy = new MemoryStorage();
    const repo = createRepository(storage, legacy);

    await repo.markAuthenticated(1_000);
    expect(await repo.isAuthenticated(5_000)).toBe(true);

    await repo.touchSession(8_000);
    expect(await repo.isAuthenticated(15_000)).toBe(true);

    // Idle expired (15_000 -> 26_000 is 11s since last activity at 8_000)
    expect(await repo.isAuthenticated(26_000)).toBe(false);
    expect(storage.getItem('sheandme_test_session')).toBeNull();
  });

  it('rejects plain forged "true" values and clears legacy localStorage keys', async () => {
    const storage = new MemoryStorage();
    const legacy = new MemoryStorage();
    storage.setItem('sheandme_test_session', 'true');
    legacy.setItem('isAuthenticated', 'true');
    legacy.setItem('sheandme_authenticated', 'true');

    const repo = createRepository(storage, legacy);
    expect(await repo.isAuthenticated(1_000)).toBe(false);
    expect(storage.getItem('sheandme_test_session')).toBeNull();
    expect(legacy.getItem('isAuthenticated')).toBeNull();
    expect(legacy.getItem('sheandme_authenticated')).toBeNull();
  });

  it('rejects a tampered expiresAt payload whose HMAC signature no longer matches', async () => {
    const storage = new MemoryStorage();
    const legacy = new MemoryStorage();
    const repo = createRepository(storage, legacy);

    await repo.markAuthenticated(1_000);
    const raw = storage.getItem('sheandme_test_session')!;
    const envelope = JSON.parse(raw) as {
      payload: { issuedAt: number; expiresAt: number; lastActivityAt: number; nonce: string };
      signature: string;
    };
    envelope.payload.expiresAt += 999_999;
    storage.setItem('sheandme_test_session', JSON.stringify(envelope));

    expect(await repo.isAuthenticated(2_000)).toBe(false);
    expect(storage.getItem('sheandme_test_session')).toBeNull();
  });
});
