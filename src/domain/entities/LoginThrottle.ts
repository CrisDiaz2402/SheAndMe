export interface LoginThrottlePolicy {
  readonly maxAttempts: number;
  readonly baseLockoutMs: number;
  readonly maxLockoutMs: number;
}

export interface LoginThrottleState {
  readonly failedAttempts: number;
  readonly lockoutCount: number;
  readonly lockedUntil: number | null;
}

export const INITIAL_THROTTLE_STATE: LoginThrottleState = {
  failedAttempts: 0,
  lockoutCount: 0,
  lockedUntil: null,
};

export function isLoginLocked(state: LoginThrottleState, now: number): boolean {
  return state.lockedUntil !== null && now < state.lockedUntil;
}

export function getRemainingLockoutSeconds(state: LoginThrottleState, now: number): number {
  if (!isLoginLocked(state, now) || state.lockedUntil === null) {
    return 0;
  }
  return Math.ceil((state.lockedUntil - now) / 1000);
}

export function getRemainingAttempts(
  state: LoginThrottleState,
  policy: LoginThrottlePolicy,
  now: number,
): number {
  if (isLoginLocked(state, now)) {
    return 0;
  }
  const activeFailures = state.lockedUntil !== null ? 0 : state.failedAttempts;
  return Math.max(0, policy.maxAttempts - activeFailures);
}

export function recordFailedAttempt(
  state: LoginThrottleState,
  policy: LoginThrottlePolicy,
  now: number,
): LoginThrottleState {
  if (isLoginLocked(state, now)) {
    return state;
  }

  const baseFailures = state.lockedUntil !== null ? 0 : state.failedAttempts;
  const failedAttempts = baseFailures + 1;

  if (failedAttempts >= policy.maxAttempts) {
    const lockoutDuration = Math.min(
      policy.baseLockoutMs * 2 ** state.lockoutCount,
      policy.maxLockoutMs,
    );
    return {
      failedAttempts: 0,
      lockoutCount: state.lockoutCount + 1,
      lockedUntil: now + lockoutDuration,
    };
  }

  return {
    failedAttempts,
    lockoutCount: state.lockoutCount,
    lockedUntil: null,
  };
}
