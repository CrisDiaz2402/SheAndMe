/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ACCESS_CODE_HASH?: string;
  readonly VITE_ACCESS_CODE_SALT?: string;
  readonly VITE_ACCESS_CODE_LENGTH?: string;
  readonly VITE_ACCESS_CODE?: string;
  readonly VITE_AUTH_STORAGE_KEY?: string;
  readonly VITE_SESSION_TTL_MINUTES?: string;
  readonly VITE_SESSION_IDLE_MINUTES?: string;
  readonly VITE_MAX_LOGIN_ATTEMPTS?: string;
  readonly VITE_LOCKOUT_SECONDS?: string;
  readonly VITE_ALBUM_DATA_URL?: string;
  readonly VITE_MUSIC_TRACK_URL?: string;
  readonly VITE_MUSIC_TRACK_TITLE?: string;
  readonly VITE_MUSIC_TRACK_SUBTITLE?: string;
  readonly VITE_MUSIC_TRACK_DEDICATION?: string;
  readonly VITE_APP_BRAND_NAME?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
