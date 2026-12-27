import type { Album } from '@domain/entities/Album';

export interface AlbumRepository {
  getAlbum(): Promise<Album>;
}
