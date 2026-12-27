import type { Album } from '@domain/entities/Album';
import type { AlbumRepository } from '../ports/AlbumRepository';

export class LoadAlbum {
  constructor(private readonly albumRepository: AlbumRepository) {}

  execute(): Promise<Album> {
    return this.albumRepository.getAlbum();
  }
}
