import { describe, expect, it } from 'vitest';
import { ContentLoadError } from '@domain/errors/DomainError';
import { HttpAlbumRepository } from './HttpAlbumRepository';

const VALID_ALBUM = {
  title: 'Nuestro álbum',
  subtitle: 'Quito',
  dedication: 'Para ti',
  moments: [
    {
      id: 'quitofest',
      title: 'Donde nos conocimos',
      place: 'Quitofest',
      items: [
        {
          type: 'video',
          url: 'https://res.cloudinary.com/demo/video/upload/v1/clip.mp4',
        },
      ],
    },
    {
      id: 'museo',
      title: 'Museo',
      items: [
        {
          type: 'image',
          url: 'https://res.cloudinary.com/demo/image/upload/v1/foto1.jpg',
        },
        {
          type: 'image',
          url: 'https://res.cloudinary.com/demo/image/upload/v1/foto2.jpg',
        },
      ],
    },
  ],
};

describe('HttpAlbumRepository', () => {
  it('parses a valid album with images and videos', async () => {
    const stubFetch: typeof fetch = async () =>
      new Response(JSON.stringify(VALID_ALBUM), { status: 200 });
    const repo = new HttpAlbumRepository('/data/album.json', stubFetch);

    await expect(repo.getAlbum()).resolves.toEqual(VALID_ALBUM);
  });

  it('rejects non-OK HTTP responses and malformed JSON', async () => {
    const notFoundRepo = new HttpAlbumRepository(
      '/data/album.json',
      async () => new Response('Missing', { status: 404 }),
    );
    const malformedRepo = new HttpAlbumRepository(
      '/data/album.json',
      async () => new Response('{broken', { status: 200 }),
    );

    await expect(notFoundRepo.getAlbum()).rejects.toThrow(ContentLoadError);
    await expect(malformedRepo.getAlbum()).rejects.toThrow(ContentLoadError);
  });

  it('rejects duplicate moment ids and moments with empty items', async () => {
    const duplicateIds = {
      ...VALID_ALBUM,
      moments: [VALID_ALBUM.moments[0], { ...VALID_ALBUM.moments[1], id: 'quitofest' }],
    };
    const emptyItems = {
      ...VALID_ALBUM,
      moments: [{ ...VALID_ALBUM.moments[0], items: [] }],
    };

    await expect(
      new HttpAlbumRepository(
        '/data/album.json',
        async () => new Response(JSON.stringify(duplicateIds), { status: 200 }),
      ).getAlbum(),
    ).rejects.toThrow(ContentLoadError);

    await expect(
      new HttpAlbumRepository(
        '/data/album.json',
        async () => new Response(JSON.stringify(emptyItems), { status: 200 }),
      ).getAlbum(),
    ).rejects.toThrow(ContentLoadError);
  });

  it.each([
    'javascript:alert(1)',
    'data:image/svg+xml,<svg></svg>',
    'http://insecure.example/photo.jpg',
    '//evil.example/photo.jpg',
  ])('rejects unsafe media or poster URL %s', async (unsafeUrl) => {
    const badUrl = {
      ...VALID_ALBUM,
      moments: [{ ...VALID_ALBUM.moments[0], items: [{ type: 'image', url: unsafeUrl }] }],
    };
    const badPoster = {
      ...VALID_ALBUM,
      moments: [
        {
          ...VALID_ALBUM.moments[0],
          items: [{ ...VALID_ALBUM.moments[0].items[0], posterUrl: unsafeUrl }],
        },
      ],
    };

    await expect(
      new HttpAlbumRepository(
        '/data/album.json',
        async () => new Response(JSON.stringify(badUrl), { status: 200 }),
      ).getAlbum(),
    ).rejects.toThrow(ContentLoadError);

    await expect(
      new HttpAlbumRepository(
        '/data/album.json',
        async () => new Response(JSON.stringify(badPoster), { status: 200 }),
      ).getAlbum(),
    ).rejects.toThrow(ContentLoadError);
  });
});
