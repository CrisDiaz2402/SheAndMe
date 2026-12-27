import type { AuthSessionRepository } from '../ports/AuthSessionRepository';

export class TouchAuthSession {
  constructor(private readonly sessionRepository: AuthSessionRepository) {}

  execute(): Promise<void> {
    return this.sessionRepository.touchSession();
  }
}
