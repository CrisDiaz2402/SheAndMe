import { describe, expect, it } from 'vitest';
import { isSessionValid, type AuthSession } from './AuthSession';

const SESSION: AuthSession = {
  issuedAt: 1_000,
  lastActivityAt: 2_000,
  expiresAt: 10_000,
  nonce: '0123456789abcdef',
};

describe('isSessionValid', () => {
  it('accepts a session within TTL and idle timeout', () => {
    expect(isSessionValid(SESSION, 5_000, 4_000)).toBe(true);
  });

  it('rejects a session once absolute TTL expires', () => {
    expect(isSessionValid(SESSION, 10_000, 60_000)).toBe(false);
    expect(isSessionValid(SESSION, 12_000, 60_000)).toBe(false);
  });

  it('rejects a session once idle timeout expires', () => {
    expect(isSessionValid(SESSION, 6_000, 4_000)).toBe(false);
    expect(isSessionValid(SESSION, 7_000, 4_000)).toBe(false);
  });

  it('rejects timestamps in the future', () => {
    expect(isSessionValid(SESSION, 500, 5_000)).toBe(false);
    expect(isSessionValid({ ...SESSION, lastActivityAt: 9_000 }, 5_000, 5_000)).toBe(false);
  });
});
