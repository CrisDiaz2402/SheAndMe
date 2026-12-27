import { AuthenticateWithCode } from '@application/use-cases/AuthenticateWithCode';
import { CheckAuthSession } from '@application/use-cases/CheckAuthSession';
import { LoadAlbum } from '@application/use-cases/LoadAlbum';
import { LogoutSession } from '@application/use-cases/LogoutSession';
import { TouchAuthSession } from '@application/use-cases/TouchAuthSession';
import { CryptoAccessCodeValidator } from '@infrastructure/auth/CryptoAccessCodeValidator';
import { SignedSessionRepository } from '@infrastructure/auth/SignedSessionRepository';
import { StorageLoginThrottleRepository } from '@infrastructure/auth/StorageLoginThrottleRepository';
import { type AppConfig, loadAppConfig } from '@infrastructure/config/appConfig';
import { HttpAlbumRepository } from '@infrastructure/content/HttpAlbumRepository';

export interface AppUseCases {
  readonly authenticateWithCode: AuthenticateWithCode;
  readonly checkAuthSession: CheckAuthSession;
  readonly touchAuthSession: TouchAuthSession;
  readonly logoutSession: LogoutSession;
  readonly loadAlbum: LoadAlbum;
}

export interface AppContainer {
  readonly config: AppConfig;
  readonly useCases: AppUseCases;
}

export function createAppContainer(env: ImportMetaEnv = import.meta.env): AppContainer {
  const config = loadAppConfig(env);
  const accessCodeValidator = new CryptoAccessCodeValidator(config.accessAuth);
  const sessionRepository = new SignedSessionRepository({
    storageKey: config.authStorageKey,
    signingSeed: config.sessionSigningSeed,
    ttlMs: config.security.sessionTtlMs,
    idleTimeoutMs: config.security.sessionIdleTimeoutMs,
  });
  const throttleRepository = new StorageLoginThrottleRepository(
    `${config.authStorageKey}_throttle`,
  );
  const albumRepository = new HttpAlbumRepository(config.albumDataUrl);

  return {
    config,
    useCases: {
      authenticateWithCode: new AuthenticateWithCode(
        accessCodeValidator,
        sessionRepository,
        throttleRepository,
        {
          maxAttempts: config.security.maxLoginAttempts,
          baseLockoutMs: config.security.baseLockoutMs,
          maxLockoutMs: config.security.maxLockoutMs,
        },
      ),
      checkAuthSession: new CheckAuthSession(sessionRepository),
      touchAuthSession: new TouchAuthSession(sessionRepository),
      logoutSession: new LogoutSession(sessionRepository),
      loadAlbum: new LoadAlbum(albumRepository),
    },
  };
}
