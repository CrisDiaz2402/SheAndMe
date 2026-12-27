import type { AuthSessionRepository } from '../ports/AuthSessionRepository';

export class CheckAuthSession {
  constructor(private readonly sessionRepository: AuthSessionRepository) {}

  execute(): Promise<boolean> {
    return this.sessionRepository.isAuthenticated();
  }
}
