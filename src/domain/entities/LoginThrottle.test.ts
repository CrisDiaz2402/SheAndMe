import { describe, expect, it } from 'vitest';
import {
  INITIAL_THROTTLE_STATE,
  getRemainingAttempts,
  getRemainingLockoutSeconds,
  isLoginLocked,
  recordFailedAttempt,
  type LoginThrottlePolicy,
} from './LoginThrottle';

const POLICY: LoginThrottlePolicy = {
  maxAttempts: 3,
  baseLockoutMs: 10_000,
  maxLockoutMs: 30_000,
};

describe('LoginThrottle', () => {
  it('tracks remaining attempts and locks on max failures', () => {
    const afterOne = recordFailedAttempt(INITIAL_THROTTLE_STATE, POLICY, 1_000);
    expect(isLoginLocked(afterOne, 1_000)).toBe(false);
    expect(getRemainingAttempts(afterOne, POLICY, 1_000)).toBe(2);

    const afterTwo = recordFailedAttempt(afterOne, POLICY, 2_000);
    expect(getRemainingAttempts(afterTwo, POLICY, 2_000)).toBe(1);

    const afterThree = recordFailedAttempt(afterTwo, POLICY, 3_000);
    expect(isLoginLocked(afterThree, 3_000)).toBe(true);
    expect(getRemainingLockoutSeconds(afterThree, 3_000)).toBe(10);
    expect(afterThree.lockoutCount).toBe(1);
  });

  it('applies exponential backoff capped at maxLockoutMs after lockout expires', () => {
    const firstLock = { failedAttempts: 0, lockoutCount: 1, lockedUntil: 10_000 };
    expect(isLoginLocked(firstLock, 10_000)).toBe(false);
    expect(getRemainingAttempts(firstLock, POLICY, 10_000)).toBe(3);

    const s1 = recordFailedAttempt(firstLock, POLICY, 10_001);
    const s2 = recordFailedAttempt(s1, POLICY, 10_002);
    const secondLock = recordFailedAttempt(s2, POLICY, 10_003);
    expect(getRemainingLockoutSeconds(secondLock, 10_003)).toBe(20);

    const thirdAttemptBase = { failedAttempts: 2, lockoutCount: 5, lockedUntil: null };
    const cappedLock = recordFailedAttempt(thirdAttemptBase, POLICY, 50_000);
    expect(getRemainingLockoutSeconds(cappedLock, 50_000)).toBe(30);
  });
});
