import {
  getRemainingAttempts,
  getRemainingLockoutSeconds,
  isLoginLocked,
  recordFailedAttempt,
  type LoginThrottlePolicy,
} from '@domain/entities/LoginThrottle';
import type { AccessCodeValidator } from '../ports/AccessCodeValidator';
import type { AuthSessionRepository } from '../ports/AuthSessionRepository';
import type { LoginThrottleRepository } from '../ports/LoginThrottleRepository';

export type AuthResult =
  | { readonly authenticated: true }
  | { readonly authenticated: false; readonly reason: 'INCOMPLETE_CODE' }
  | {
      readonly authenticated: false;
      readonly reason: 'INVALID_CODE';
      readonly remainingAttempts: number;
    }
  | {
      readonly authenticated: false;
      readonly reason: 'LOCKED_OUT';
      readonly retryAfterSeconds: number;
    };

export class AuthenticateWithCode {
  constructor(
    private readonly validator: AccessCodeValidator,
    private readonly sessionRepository: AuthSessionRepository,
    private readonly throttleRepository: LoginThrottleRepository,
    private readonly throttlePolicy: LoginThrottlePolicy,
    private readonly nowProvider: () => number = () => Date.now(),
  ) {}

  getRequiredCodeLength(): number {
    return this.validator.requiredLength;
  }

  getLockoutSeconds(): number {
    return getRemainingLockoutSeconds(this.throttleRepository.load(), this.nowProvider());
  }

  async execute(candidateCode: string): Promise<AuthResult> {
    const now = this.nowProvider();
    const currentThrottle = this.throttleRepository.load();

    if (isLoginLocked(currentThrottle, now)) {
      return {
        authenticated: false,
        reason: 'LOCKED_OUT',
        retryAfterSeconds: getRemainingLockoutSeconds(currentThrottle, now),
      };
    }

    if (candidateCode.length !== this.validator.requiredLength) {
      return { authenticated: false, reason: 'INCOMPLETE_CODE' };
    }

    const isMatch = await this.validator.isValid(candidateCode);
    if (isMatch) {
      this.throttleRepository.clear();
      await this.sessionRepository.markAuthenticated(now);
      return { authenticated: true };
    }

    const nextThrottle = recordFailedAttempt(currentThrottle, this.throttlePolicy, now);
    this.throttleRepository.save(nextThrottle);

    if (isLoginLocked(nextThrottle, now)) {
      return {
        authenticated: false,
        reason: 'LOCKED_OUT',
        retryAfterSeconds: getRemainingLockoutSeconds(nextThrottle, now),
      };
    }

    return {
      authenticated: false,
      reason: 'INVALID_CODE',
      remainingAttempts: getRemainingAttempts(nextThrottle, this.throttlePolicy, now),
    };
  }
}
