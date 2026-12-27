import type { LoginThrottleRepository } from '@application/ports/LoginThrottleRepository';
import {
  INITIAL_THROTTLE_STATE,
  type LoginThrottleState,
} from '@domain/entities/LoginThrottle';

type StoragePort = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function resolveDefaultStorage(): StoragePort | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidThrottleState(value: unknown): value is LoginThrottleState {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.failedAttempts === 'number' &&
    Number.isInteger(candidate.failedAttempts) &&
    candidate.failedAttempts >= 0 &&
    typeof candidate.lockoutCount === 'number' &&
    Number.isInteger(candidate.lockoutCount) &&
    candidate.lockoutCount >= 0 &&
    (candidate.lockedUntil === null ||
      (typeof candidate.lockedUntil === 'number' && Number.isFinite(candidate.lockedUntil)))
  );
}

export class StorageLoginThrottleRepository implements LoginThrottleRepository {
  private readonly storage: StoragePort | null;
  private memoryMirror: LoginThrottleState = INITIAL_THROTTLE_STATE;

  constructor(
    private readonly storageKey: string,
    storage?: StoragePort,
  ) {
    this.storage = storage ?? resolveDefaultStorage();
  }

  load(): LoginThrottleState {
    if (!this.storage) {
      return this.memoryMirror;
    }

    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) {
        return this.memoryMirror;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!isValidThrottleState(parsed)) {
        return this.memoryMirror;
      }
      this.memoryMirror = parsed;
      return parsed;
    } catch {
      return this.memoryMirror;
    }
  }

  save(state: LoginThrottleState): void {
    this.memoryMirror = state;
    if (!this.storage) {
      return;
    }
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(state));
    } catch {
      // Fall back to in-memory mirror when storage writes are blocked.
    }
  }

  clear(): void {
    this.memoryMirror = INITIAL_THROTTLE_STATE;
    if (!this.storage) {
      return;
    }
    try {
      this.storage.removeItem(this.storageKey);
    } catch {
      // Ignore storage removal errors in restricted browsing modes.
    }
  }
}
