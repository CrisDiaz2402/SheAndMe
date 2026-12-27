import type { MusicTrack } from '@domain/entities/MusicTrack';
import { InvalidConfigurationError } from '@domain/errors/DomainError';
import type { AccessAuthConfig } from '@infrastructure/auth/CryptoAccessCodeValidator';
import { isSafeAssetUrl } from '@infrastructure/content/urlSafety';

export interface SecurityConfig {
  readonly sessionTtlMs: number;
  readonly sessionIdleTimeoutMs: number;
  readonly maxLoginAttempts: number;
  readonly baseLockoutMs: number;
  readonly maxLockoutMs: number;
}

export interface AppConfig {
  readonly accessAuth: AccessAuthConfig;
  readonly sessionSigningSeed: string;
  readonly authStorageKey: string;
  readonly security: SecurityConfig;
  readonly albumDataUrl: string;
  readonly brandName: string;
  readonly musicTrack: MusicTrack;
}

const NUMERIC_CODE_PATTERN = /^\d+$/;
const HEX_64_PATTERN = /^[0-9a-f]{64}$/i;
const DEFAULT_SESSION_TTL_MINUTES = 30;
const DEFAULT_SESSION_IDLE_MINUTES = 15;
const DEFAULT_MAX_LOGIN_ATTEMPTS = 5;
const DEFAULT_LOCKOUT_SECONDS = 60;
const MAX_LOCKOUT_MULTIPLIER = 10;

function readNonEmpty(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : fallback;
}

function readPositiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value?.trim() ?? '', 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

function readAccessAuth(env: ImportMetaEnv): { accessAuth: AccessAuthConfig; signingSeed: string } {
  const hashHex = env.VITE_ACCESS_CODE_HASH?.trim() ?? '';
  const salt = env.VITE_ACCESS_CODE_SALT?.trim() ?? '';
  const lengthRaw = env.VITE_ACCESS_CODE_LENGTH?.trim() ?? '';

  if (hashHex.length > 0 || salt.length > 0) {
    const length = Number.parseInt(lengthRaw, 10);
    if (!HEX_64_PATTERN.test(hashHex) || salt.length === 0 || !Number.isInteger(length) || length <= 0) {
      throw new InvalidConfigurationError(
        'Configuración hash inválida: revisa VITE_ACCESS_CODE_HASH, VITE_ACCESS_CODE_SALT y VITE_ACCESS_CODE_LENGTH (generados con "npm run hash-pin -- <PIN>").',
      );
    }
    return {
      accessAuth: { mode: 'hash', hashHex: hashHex.toLowerCase(), salt, length },
      signingSeed: `${hashHex.toLowerCase()}:${salt}`,
    };
  }

  const plainCode = env.VITE_ACCESS_CODE?.trim() ?? '';
  if (!NUMERIC_CODE_PATTERN.test(plainCode)) {
    throw new InvalidConfigurationError(
      'Falta configurar VITE_ACCESS_CODE_HASH / VITE_ACCESS_CODE_SALT / VITE_ACCESS_CODE_LENGTH (o VITE_ACCESS_CODE) en .env o en Vercel.',
    );
  }

  return {
    accessAuth: { mode: 'plain', code: plainCode, length: plainCode.length },
    signingSeed: `plain:${plainCode}`,
  };
}

function assertSafeUrl(url: string, variableName: string): string {
  if (!isSafeAssetUrl(url)) {
    throw new InvalidConfigurationError(
      `La variable ${variableName} debe ser una ruta relativa segura (/) o una URL https://.`,
    );
  }
  return url;
}

export function loadAppConfig(env: ImportMetaEnv): AppConfig {
  const { accessAuth, signingSeed } = readAccessAuth(env);
  const albumDataUrl = assertSafeUrl(
    readNonEmpty(env.VITE_ALBUM_DATA_URL, '/data/album.json'),
    'VITE_ALBUM_DATA_URL',
  );
  const audioUrl = assertSafeUrl(
    readNonEmpty(env.VITE_MUSIC_TRACK_URL, '/assets/music/chachacha.mp3'),
    'VITE_MUSIC_TRACK_URL',
  );

  const ttlMinutes = readPositiveInteger(env.VITE_SESSION_TTL_MINUTES, DEFAULT_SESSION_TTL_MINUTES);
  const idleMinutes = readPositiveInteger(
    env.VITE_SESSION_IDLE_MINUTES,
    DEFAULT_SESSION_IDLE_MINUTES,
  );
  const effectiveIdleMinutes = Math.min(idleMinutes, ttlMinutes);
  const baseLockoutMs =
    readPositiveInteger(env.VITE_LOCKOUT_SECONDS, DEFAULT_LOCKOUT_SECONDS) * 1000;

  return {
    accessAuth,
    sessionSigningSeed: signingSeed,
    authStorageKey: readNonEmpty(env.VITE_AUTH_STORAGE_KEY, 'sheandme_authenticated'),
    security: {
      sessionTtlMs: ttlMinutes * 60_000,
      sessionIdleTimeoutMs: effectiveIdleMinutes * 60_000,
      maxLoginAttempts: readPositiveInteger(env.VITE_MAX_LOGIN_ATTEMPTS, DEFAULT_MAX_LOGIN_ATTEMPTS),
      baseLockoutMs,
      maxLockoutMs: baseLockoutMs * MAX_LOCKOUT_MULTIPLIER,
    },
    albumDataUrl,
    brandName: readNonEmpty(env.VITE_APP_BRAND_NAME, 'Para Ti'),
    musicTrack: {
      audioUrl,
      title: readNonEmpty(env.VITE_MUSIC_TRACK_TITLE, 'Nuestra Canción'),
      subtitle: readNonEmpty(env.VITE_MUSIC_TRACK_SUBTITLE, 'La melodía de nuestro amor'),
      dedication: readNonEmpty(
        env.VITE_MUSIC_TRACK_DEDICATION,
        'Esta es la canción que sonaba cuando nos estábamos conociendo...',
      ),
    },
  };
}
