import type { LoginThrottleState } from '@domain/entities/LoginThrottle';

export interface LoginThrottleRepository {
  load(): LoginThrottleState;
  save(state: LoginThrottleState): void;
  clear(): void;
}
