import { describe, expect, it } from 'vitest';
import {
  INITIAL_THROTTLE_STATE,
  type LoginThrottlePolicy,
  type LoginThrottleState,
} from '@domain/entities/LoginThrottle';
import type { AccessCodeValidator } from '../ports/AccessCodeValidator';
import type { AuthSessionRepository } from '../ports/AuthSessionRepository';
import type { LoginThrottleRepository } from '../ports/LoginThrottleRepository';
import { AuthenticateWithCode } from './AuthenticateWithCode';

class InMemorySessionRepository implements AuthSessionRepository {
  private authenticated = false;

  async isAuthenticated(): Promise<boolean> {
    return this.authenticated;
  }

  async markAuthenticated(): Promise<void> {
    this.authenticated = true;
  }

  async touchSession(): Promise<void> {
    // no-op for unit test
  }

  clearSession(): void {
    this.authenticated = false;
  }
}

class InMemoryThrottleRepository implements LoginThrottleRepository {
  private state: LoginThrottleState = INITIAL_THROTTLE_STATE;

  load(): LoginThrottleState {
    return this.state;
  }

  save(state: LoginThrottleState): void {
    this.state = state;
  }

  clear(): void {
    this.state = INITIAL_THROTTLE_STATE;
  }
}

function createValidator(expected: string): AccessCodeValidator {
  return {
    requiredLength: expected.length,
    isValid: async (candidate) => candidate === expected,
  };
}

const POLICY: LoginThrottlePolicy = {
  maxAttempts: 2,
  baseLockoutMs: 30_000,
  maxLockoutMs: 120_000,
};

describe('AuthenticateWithCode', () => {
  it('authenticates, persists session, and resets throttle when code matches', async () => {
    const session = new InMemorySessionRepository();
    const throttle = new InMemoryThrottleRepository();
    let now = 1_000;
    const useCase = new AuthenticateWithCode(
      createValidator('1234'),
      session,
      throttle,
      POLICY,
      () => now,
    );

    const fail = await useCase.execute('0000');
    expect(fail).toEqual({ authenticated: false, reason: 'INVALID_CODE', remainingAttempts: 1 });

    now = 2_000;
    const ok = await useCase.execute('1234');
    expect(ok).toEqual({ authenticated: true });
    expect(await session.isAuthenticated()).toBe(true);
    expect(throttle.load()).toEqual(INITIAL_THROTTLE_STATE);
  });

  it('rejects incomplete code without consuming attempts', async () => {
    const session = new InMemorySessionRepository();
    const throttle = new InMemoryThrottleRepository();
    const useCase = new AuthenticateWithCode(createValidator('1234'), session, throttle, POLICY);

    const result = await useCase.execute('12');

    expect(result).toEqual({ authenticated: false, reason: 'INCOMPLETE_CODE' });
    expect(throttle.load()).toEqual(INITIAL_THROTTLE_STATE);
  });

  it('locks out after max failed attempts and blocks even the valid code while locked', async () => {
    const session = new InMemorySessionRepository();
    const throttle = new InMemoryThrottleRepository();
    const now = 5_000;
    const useCase = new AuthenticateWithCode(
      createValidator('1234'),
      session,
      throttle,
      POLICY,
      () => now,
    );

    await useCase.execute('9999');
    const lockResult = await useCase.execute('8888');
    expect(lockResult).toEqual({
      authenticated: false,
      reason: 'LOCKED_OUT',
      retryAfterSeconds: 30,
    });

    const attemptWhileLocked = await useCase.execute('1234');
    expect(attemptWhileLocked).toEqual({
      authenticated: false,
      reason: 'LOCKED_OUT',
      retryAfterSeconds: 30,
    });
    expect(await session.isAuthenticated()).toBe(false);
  });
});
