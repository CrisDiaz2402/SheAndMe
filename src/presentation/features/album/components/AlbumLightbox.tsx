import { useCallback, useEffect, useRef, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { AlbumMediaEntry } from '@domain/entities/Album';
import {
  buildImageSrcSet,
  optimizeCloudinaryImageUrl,
  resolveVideoPosterUrl,
} from '@domain/entities/CloudinaryMedia';
import { detectSwipeAxis, shouldCompleteSwipe, startsAtScreenEdge } from '../swipe';

interface AlbumLightboxProps {
  readonly entries: readonly AlbumMediaEntry[];
  readonly activeIndex: number | null;
  readonly onClose: () => void;
  readonly onChangeIndex: (nextIndex: number) => void;
  readonly onVideoPlay: () => void;
}

const VIEWER_WIDTHS = [640, 960, 1400, 2000] as const;

const VIEWER_BUTTON =
  'flex h-12 w-12 flex-shrink-0 cursor-pointer items-center justify-center text-ink transition-colors hover:bg-navy active:bg-navy';

export function AlbumLightbox({
  entries,
  activeIndex,
  onClose,
  onChangeIndex,
  onVideoPlay,
}: AlbumLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  const entry = activeIndex === null ? undefined : entries[activeIndex];
  const isOpen = entry !== undefined;
  const hasMultiple = entries.length > 1;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const move = useCallback(
    (offset: 1 | -1) => {
      if (activeIndex === null || !hasMultiple) return;
      onChangeIndex((activeIndex + offset + entries.length) % entries.length);
    },
    [activeIndex, entries.length, hasMultiple, onChangeIndex],
  );

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // A focused video uses the arrows to seek.
      if (event.target instanceof HTMLVideoElement) return;
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowLeft') move(-1);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, move]);

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    const isZoomed = (window.visualViewport?.scale ?? 1) > 1.01;
    const canSwipe =
      event.isPrimary && !isZoomed && !startsAtScreenEdge(event.clientX, window.innerWidth);
    swipeStartRef.current = canSwipe
      ? { x: event.clientX, y: event.clientY, time: event.timeStamp }
      : null;
  };

  const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;

    const deltaX = event.clientX - start.x;
    if (detectSwipeAxis(deltaX, event.clientY - start.y) !== 'horizontal') return;

    const distance = Math.abs(deltaX);
    const velocity = distance / Math.max(1, event.timeStamp - start.time);
    if (shouldCompleteSwipe(distance / window.innerWidth, velocity)) {
      move(deltaX < 0 ? 1 : -1);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby={isOpen ? 'album-viewer-title' : undefined}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-black p-0 text-ink"
    >
      {entry && activeIndex !== null && (
        <div className="flex h-full flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] short:flex-row">
          {entry.media.type === 'video' ? (
            <video
              key={activeIndex}
              src={entry.media.url}
              poster={resolveVideoPosterUrl(entry.media, 1400)}
              controls
              preload="metadata"
              playsInline
              onPlay={onVideoPlay}
              className="min-h-0 w-full min-w-0 flex-1 bg-black object-contain"
            >
              Tu navegador no puede reproducir este video.
            </video>
          ) : (
            <div
              className="min-h-0 min-w-0 flex-1"
              style={{ touchAction: 'pan-y pinch-zoom' }}
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => {
                swipeStartRef.current = null;
              }}
            >
              <img
                key={activeIndex}
                src={optimizeCloudinaryImageUrl(entry.media.url, 1400)}
                srcSet={buildImageSrcSet(entry.media.url, VIEWER_WIDTHS)}
                sizes="100vw"
                alt={entry.media.alt?.trim() || entry.moment.title}
                draggable={false}
                className="h-full w-full object-contain select-none"
              />
            </div>
          )}

          <div className="flex-shrink-0 px-4 pt-3 pb-2 short:flex short:w-64 short:flex-col short:justify-between desk:px-8">
            <div className="mx-auto w-full max-w-2xl">
              <h2 id="album-viewer-title" className="font-pen text-4xl">
                {entry.moment.title}
              </h2>
              {entry.moment.place && (
                <p className="mt-1 text-sm text-ink-soft">{entry.moment.place}</p>
              )}
            </div>

            <div className="mx-auto mt-2 flex w-full max-w-2xl items-center justify-between">
              <div className="flex items-center">
                {hasMultiple && (
                  <>
                    <button
                      type="button"
                      onClick={() => move(-1)}
                      aria-label="Anterior"
                      className={`${VIEWER_BUTTON} -ml-3`}
                    >
                      <ChevronLeft size={26} aria-hidden="true" />
                    </button>
                    <span className="min-w-16 text-center text-sm tabular-nums text-ink-soft">
                      {activeIndex + 1} de {entries.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => move(1)}
                      aria-label="Siguiente"
                      className={VIEWER_BUTTON}
                    >
                      <ChevronRight size={26} aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Volver al álbum"
                className={`${VIEWER_BUTTON} -mr-3`}
              >
                <X size={26} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
