import type { AlbumMedia } from './CloudinaryMedia';

export interface AlbumMoment {
  readonly id: string;
  readonly title: string;
  readonly caption?: string;
  readonly place?: string;
  readonly date?: string;
  readonly items: readonly AlbumMedia[];
}

export interface Album {
  readonly title: string;
  readonly subtitle?: string;
  readonly dedication?: string;
  readonly moments: readonly AlbumMoment[];
}

export interface AlbumPage {
  readonly key: string;
  readonly momentId: string;
  readonly title: string;
  readonly caption?: string;
  readonly place?: string;
  readonly date?: string;
  readonly items: readonly AlbumMedia[];
  readonly mediaOffset: number;
  readonly part: number;
  readonly totalParts: number;
}

export interface AlbumMediaEntry {
  readonly media: AlbumMedia;
  readonly moment: AlbumMoment;
}

export const MAX_ITEMS_PER_PAGE = 4;

/**
 * Turns moments into album pages. Moments with more items than fit on one page
 * are split evenly across consecutive pages, so the album grows on its own.
 */
export function paginateAlbum(
  album: Album,
  maxItemsPerPage: number = MAX_ITEMS_PER_PAGE,
): readonly AlbumPage[] {
  const pages: AlbumPage[] = [];
  let mediaOffset = 0;

  for (const moment of album.moments) {
    const totalParts = Math.max(1, Math.ceil(moment.items.length / maxItemsPerPage));
    const chunkSize = Math.ceil(moment.items.length / totalParts);

    for (let partIndex = 0; partIndex < totalParts; partIndex += 1) {
      const items = moment.items.slice(partIndex * chunkSize, (partIndex + 1) * chunkSize);
      pages.push({
        key: `${moment.id}-${partIndex + 1}`,
        momentId: moment.id,
        title: moment.title,
        caption: moment.caption,
        place: moment.place,
        date: moment.date,
        items,
        mediaOffset,
        part: partIndex + 1,
        totalParts,
      });
      mediaOffset += items.length;
    }
  }

  return pages;
}

export function flattenAlbumMedia(album: Album): readonly AlbumMediaEntry[] {
  return album.moments.flatMap((moment) => moment.items.map((media) => ({ media, moment })));
}
