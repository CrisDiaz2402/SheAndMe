import { useState, type CSSProperties } from 'react';
import { ImageOff, Play } from 'lucide-react';
import {
  buildImageSrcSet,
  resolveMediaPreviewUrl,
  type AlbumMedia,
} from '@domain/entities/CloudinaryMedia';

interface AlbumPhotoFrameProps {
  readonly media: AlbumMedia;
  readonly fallbackAlt: string;
  readonly sizes: string;
  readonly tiltClass?: string;
  readonly onOpen: () => void;
}

const PREVIEW_WIDTHS = [360, 640, 960, 1400] as const;
const DEFAULT_PREVIEW_WIDTH = 960;
/** Phone photos are 3:4, so assuming it avoids a jump when they load. */
const DEFAULT_RATIO = 3 / 4;

export function AlbumPhotoFrame({
  media,
  fallbackAlt,
  sizes,
  tiltClass = '',
  onOpen,
}: AlbumPhotoFrameProps) {
  const [hasError, setHasError] = useState(false);
  const [ratio, setRatio] = useState(DEFAULT_RATIO);
  const previewUrl = resolveMediaPreviewUrl(media, DEFAULT_PREVIEW_WIDTH);
  const isVideo = media.type === 'video';
  const altText = media.alt?.trim() || fallbackAlt;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${isVideo ? 'Ver video' : 'Ver foto'}: ${altText}`}
      className={`print ${tiltClass}`}
      style={{ '--ratio': ratio } as CSSProperties}
    >
      {previewUrl && !hasError ? (
        <img
          src={previewUrl}
          srcSet={isVideo ? undefined : buildImageSrcSet(media.url, PREVIEW_WIDTHS)}
          sizes={sizes}
          alt=""
          draggable={false}
          onLoad={({ currentTarget: image }) => {
            if (image.naturalHeight > 0) {
              setRatio(image.naturalWidth / image.naturalHeight);
            }
          }}
          onError={() => setHasError(true)}
          className="h-full w-full bg-black object-cover select-none"
        />
      ) : (
        <span className="flex h-full w-full flex-col items-center justify-center gap-2 bg-black p-2 text-center text-sm text-ink-soft">
          {!isVideo && <ImageOff size={24} strokeWidth={1.5} aria-hidden="true" />}
          {isVideo ? '' : 'No se pudo cargar la foto'}
        </span>
      )}

      <span aria-hidden="true" className="print-corner" />
      <span aria-hidden="true" className="print-corner" />
      <span aria-hidden="true" className="print-corner" />
      <span aria-hidden="true" className="print-corner" />

      {isVideo && (
        <span className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-red text-ink">
          <Play size={26} fill="currentColor" className="translate-x-0.5" aria-hidden="true" />
        </span>
      )}
    </button>
  );
}
