import { describe, expect, it } from 'vitest';
import { flattenAlbumMedia, paginateAlbum, type Album } from './Album';

function makeImages(count: number) {
  return Array.from({ length: count }, (_, idx) => ({
    type: 'image' as const,
    url: `https://res.cloudinary.com/demo/image/upload/v1/foto-${idx + 1}.jpg`,
  }));
}

describe('Album pagination', () => {
  it('keeps moments of 1 to 4 items on a single page with accurate mediaOffset', () => {
    const album: Album = {
      title: 'Prueba',
      moments: [
        { id: 'm1', title: 'Uno', items: makeImages(1) },
        { id: 'm2', title: 'Cuatro', items: makeImages(4) },
      ],
    };

    const pages = paginateAlbum(album);
    expect(pages).toHaveLength(2);
    expect(pages[0]).toMatchObject({ key: 'm1-1', mediaOffset: 0, part: 1, totalParts: 1 });
    expect(pages[1]).toMatchObject({ key: 'm2-1', mediaOffset: 1, part: 1, totalParts: 1 });
    expect(flattenAlbumMedia(album)).toHaveLength(5);
  });

  it('splits large moments evenly across consecutive pages automatically', () => {
    const album: Album = {
      title: 'Prueba grande',
      moments: [{ id: 'viaje', title: 'Viaje largo', items: makeImages(5) }],
    };

    const pages = paginateAlbum(album);
    expect(pages).toHaveLength(2);
    expect(pages[0].items).toHaveLength(3);
    expect(pages[0]).toMatchObject({ key: 'viaje-1', mediaOffset: 0, part: 1, totalParts: 2 });
    expect(pages[1].items).toHaveLength(2);
    expect(pages[1]).toMatchObject({ key: 'viaje-2', mediaOffset: 3, part: 2, totalParts: 2 });
  });
});
