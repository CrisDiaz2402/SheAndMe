export type AlbumMediaType = 'image' | 'video';

export interface AlbumMedia {
  readonly type: AlbumMediaType;
  readonly url: string;
  readonly posterUrl?: string;
  readonly alt?: string;
}

const CLOUDINARY_HOST = 'res.cloudinary.com';
const IMAGE_UPLOAD_SEGMENT = '/image/upload/';
const VIDEO_UPLOAD_SEGMENT = '/video/upload/';
const VIDEO_EXTENSION_PATTERN = /\.(mp4|webm|mov|m4v)$/i;
const TRANSFORMATION_SEGMENT_PATTERN = /^[a-z]{1,3}_[^/]+$/;

export function isCloudinaryUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && parsed.hostname === CLOUDINARY_HOST;
  } catch {
    return false;
  }
}

function hasTransformation(pathAfterUpload: string): boolean {
  const firstSegment = pathAfterUpload.split('/')[0] ?? '';
  return TRANSFORMATION_SEGMENT_PATTERN.test(firstSegment);
}

function rewriteCloudinaryPath(
  rawUrl: string,
  uploadSegment: string,
  rewrite: (pathAfterUpload: string) => string,
): string | undefined {
  if (!isCloudinaryUrl(rawUrl)) {
    return undefined;
  }
  const parsed = new URL(rawUrl);
  const segmentIndex = parsed.pathname.indexOf(uploadSegment);
  if (segmentIndex === -1) {
    return undefined;
  }
  const prefix = parsed.pathname.slice(0, segmentIndex + uploadSegment.length);
  const suffix = parsed.pathname.slice(segmentIndex + uploadSegment.length);
  parsed.pathname = `${prefix}${rewrite(suffix)}`;
  return parsed.toString();
}

export function optimizeCloudinaryImageUrl(rawUrl: string, width: number): string {
  const optimized = rewriteCloudinaryPath(rawUrl, IMAGE_UPLOAD_SEGMENT, (suffix) =>
    hasTransformation(suffix) ? suffix : `f_auto,q_auto,c_limit,w_${width}/${suffix}`,
  );
  return optimized ?? rawUrl;
}

/** Lists the same photo at several widths so phones never download the full-size file. */
export function buildImageSrcSet(rawUrl: string, widths: readonly number[]): string | undefined {
  if (optimizeCloudinaryImageUrl(rawUrl, 1) === rawUrl) {
    return undefined;
  }
  return widths.map((width) => `${optimizeCloudinaryImageUrl(rawUrl, width)} ${width}w`).join(', ');
}

export function resolveVideoPosterUrl(media: AlbumMedia, width = 1400): string | undefined {
  const explicitPoster = media.posterUrl?.trim();
  if (explicitPoster) {
    return optimizeCloudinaryImageUrl(explicitPoster, width);
  }
  if (media.type !== 'video') {
    return undefined;
  }
  return rewriteCloudinaryPath(media.url, VIDEO_UPLOAD_SEGMENT, (suffix) => {
    const transformed = hasTransformation(suffix)
      ? suffix
      : `so_0,f_jpg,q_auto,c_limit,w_${width}/${suffix}`;
    return transformed.replace(VIDEO_EXTENSION_PATTERN, '.jpg');
  });
}

export function resolveMediaPreviewUrl(media: AlbumMedia, width: number): string | undefined {
  return media.type === 'image'
    ? optimizeCloudinaryImageUrl(media.url, width)
    : resolveVideoPosterUrl(media, width);
}
