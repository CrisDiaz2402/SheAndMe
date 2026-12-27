export interface AuthSessionRepository {
  isAuthenticated(now?: number): Promise<boolean>;
  markAuthenticated(now?: number): Promise<void>;
  touchSession(now?: number): Promise<void>;
  clearSession(): void;
}
