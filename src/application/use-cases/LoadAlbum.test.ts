import { describe, expect, it } from 'vitest';
import type { Album } from '@domain/entities/Album';
import { ContentLoadError } from '@domain/errors/DomainError';
import type { AlbumRepository } from '../ports/AlbumRepository';
import { LoadAlbum } from './LoadAlbum';

const SAMPLE_ALBUM: Album = {
  title: 'Nuestro álbum',
  moments: [
    {
      id: 'm1',
      title: 'Quitofest',
      items: [
        {
          type: 'video',
          url: 'https://res.cloudinary.com/demo/video/upload/v1/quitofest.mp4',
        },
      ],
    },
  ],
};

describe('LoadAlbum', () => {
  it('returns the album provided by the repository', async () => {
    const repository: AlbumRepository = {
      getAlbum: async () => SAMPLE_ALBUM,
    };
    const useCase = new LoadAlbum(repository);

    await expect(useCase.execute()).resolves.toEqual(SAMPLE_ALBUM);
  });

  it('propagates ContentLoadError when loading fails', async () => {
    const repository: AlbumRepository = {
      getAlbum: async () => {
        throw new ContentLoadError('Error de red');
      },
    };
    const useCase = new LoadAlbum(repository);

    await expect(useCase.execute()).rejects.toThrow(ContentLoadError);
  });
});
