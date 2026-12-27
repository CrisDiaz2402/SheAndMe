import type { AlbumRepository } from '@application/ports/AlbumRepository';
import type { Album, AlbumMoment } from '@domain/entities/Album';
import type { AlbumMedia } from '@domain/entities/CloudinaryMedia';
import { ContentLoadError } from '@domain/errors/DomainError';
import { isSafeAssetUrl } from './urlSafety';

type Fetcher = typeof fetch;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || typeof value === 'string';
}

function isSafeUrl(value: unknown): boolean {
  return typeof value === 'string' && isSafeAssetUrl(value);
}

function isAlbumMedia(value: unknown): value is AlbumMedia {
  return (
    isRecord(value) &&
    (value.type === 'image' || value.type === 'video') &&
    isSafeUrl(value.url) &&
    (value.posterUrl === undefined || isSafeUrl(value.posterUrl)) &&
    isOptionalString(value.alt)
  );
}

function isAlbumMoment(value: unknown): value is AlbumMoment {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.title) &&
    isOptionalString(value.caption) &&
    isOptionalString(value.place) &&
    isOptionalString(value.date) &&
    Array.isArray(value.items) &&
    value.items.length > 0 &&
    value.items.every(isAlbumMedia)
  );
}

function isAlbum(value: unknown): value is Album {
  return (
    isRecord(value) &&
    isNonEmptyString(value.title) &&
    isOptionalString(value.subtitle) &&
    isOptionalString(value.dedication) &&
    Array.isArray(value.moments) &&
    value.moments.every(isAlbumMoment)
  );
}

function hasUniqueMomentIds(album: Album): boolean {
  const ids = album.moments.map((moment) => moment.id);
  return new Set(ids).size === ids.length;
}

export class HttpAlbumRepository implements AlbumRepository {
  private readonly fetcher: Fetcher;

  constructor(
    private readonly dataUrl: string,
    fetcher?: Fetcher,
  ) {
    this.fetcher = fetcher ?? ((...args) => globalThis.fetch(...args));
  }

  async getAlbum(): Promise<Album> {
    let response: Response;
    try {
      response = await this.fetcher(this.dataUrl, {
        credentials: 'same-origin',
        cache: 'no-store',
      });
    } catch {
      throw new ContentLoadError(`No se pudo conectar con ${this.dataUrl}.`);
    }

    if (!response.ok) {
      throw new ContentLoadError(
        `No se pudo cargar el álbum desde ${this.dataUrl} (HTTP ${response.status}).`,
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new ContentLoadError(`El archivo ${this.dataUrl} no contiene un JSON válido.`);
    }

    if (!isAlbum(payload)) {
      throw new ContentLoadError(
        `Revisa ${this.dataUrl}: cada recuerdo necesita id, title y al menos un elemento con type "image" o "video" y una URL https:// o una ruta que empiece con /.`,
      );
    }

    if (!hasUniqueMomentIds(payload)) {
      throw new ContentLoadError(`Revisa ${this.dataUrl}: hay recuerdos con el mismo id.`);
    }

    return payload;
  }
}
