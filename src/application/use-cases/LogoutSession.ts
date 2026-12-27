import type { AuthSessionRepository } from '../ports/AuthSessionRepository';

export class LogoutSession {
  constructor(private readonly sessionRepository: AuthSessionRepository) {}

  execute(): void {
    this.sessionRepository.clearSession();
  }
}
