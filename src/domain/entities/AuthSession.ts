export interface AuthSession {
  readonly issuedAt: number;
  readonly expiresAt: number;
  readonly lastActivityAt: number;
  readonly nonce: string;
}

export function isSessionValid(session: AuthSession, now: number, idleTimeoutMs: number): boolean {
  if (!Number.isFinite(now) || !Number.isFinite(idleTimeoutMs) || idleTimeoutMs <= 0) {
    return false;
  }
  if (session.issuedAt > now) {
    return false;
  }
  if (now >= session.expiresAt) {
    return false;
  }
  if (session.lastActivityAt > now) {
    return false;
  }
  return now - session.lastActivityAt < idleTimeoutMs;
}
