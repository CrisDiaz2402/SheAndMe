import { useMemo, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { flattenAlbumMedia, paginateAlbum, type Album } from '@domain/entities/Album';
import { useAlbumBook } from '@presentation/hooks/useAlbumBook';
import { usePageTurnGesture } from '@presentation/hooks/usePageTurnGesture';
import { describeStep, type BookFace } from '../bookSteps';
import { AlbumBackCover, AlbumFrontCover } from './AlbumCover';
import { AlbumLeaf } from './AlbumLeaf';
import { AlbumLightbox } from './AlbumLightbox';
import { AlbumBlankSheet, AlbumPageSheet } from './AlbumPageSheet';

interface AlbumBookProps {
  readonly album: Album;
  readonly isActive: boolean;
  readonly onOpenMusic: () => void;
  readonly onLogout: () => void;
  readonly onVideoPlay: () => void;
}

/** Sheets kept ready on each side, so their photos are loaded before the turn. */
const NEARBY_LEAVES = 2;

const ARROW_BUTTON =
  'flex h-11 w-11 flex-shrink-0 cursor-pointer items-center justify-center text-ink transition-colors hover:bg-navy active:bg-navy disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent';

export function AlbumBook({
  album,
  isActive,
  onOpenMusic,
  onLogout,
  onVideoPlay,
}: AlbumBookProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const pages = useMemo(() => paginateAlbum(album), [album]);
  const entries = useMemo(() => flattenAlbumMedia(album), [album]);

  const book = useAlbumBook(pages.length, !isActive || lightboxIndex !== null);
  const gesture = usePageTurnGesture(book);

  const lastStep = book.steps.length - 1;
  const stepLabel = describeStep(book.steps[book.step], pages.length);

  const renderFace = (face: BookFace | null | undefined, side: 'left' | 'right') => {
    switch (face?.kind) {
      case 'cover':
        return <AlbumFrontCover album={album} onOpen={() => book.turn('next')} />;
      case 'page':
        return (
          <AlbumPageSheet page={pages[face.pageIndex]} side={side} onOpenMedia={setLightboxIndex} />
        );
      case 'blank':
        return <AlbumBlankSheet />;
      case 'back-cover':
        return (
          <AlbumBackCover
            onRestart={() => book.goToStep(0)}
            onOpenMusic={onOpenMusic}
            onLogout={onLogout}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div
        ref={book.stageRef}
        tabIndex={-1}
        role="group"
        aria-label="Álbum"
        className="book-stage min-h-0 flex-1 outline-none"
        {...gesture}
      >
        <div ref={book.bookRef} className="book" data-wide={book.isWide}>
          {book.steps.map((step, index) =>
            Math.abs(index - book.step) > NEARBY_LEAVES ? null : (
              <AlbumLeaf
                key={index}
                index={index}
                front={renderFace(step.right, 'right')}
                back={renderFace(book.steps[index + 1]?.left, 'left')}
                isFrontVisible={index === book.step}
                isBackVisible={index === book.step - 1}
                register={book.registerLeaf}
              />
            ),
          )}
        </div>
      </div>

      <nav
        aria-label="Páginas del álbum"
        className="mx-auto flex w-full max-w-2xl flex-shrink-0 items-center gap-2 px-2 py-0.5"
      >
        <button
          type="button"
          onClick={() => book.turn('prev')}
          disabled={book.step === 0}
          aria-label="Página anterior"
          className={ARROW_BUTTON}
        >
          <ChevronLeft size={24} aria-hidden="true" />
        </button>

        <input
          type="range"
          min={0}
          max={lastStep}
          value={book.step}
          onChange={(event) => book.goToStep(Number(event.target.value))}
          aria-label="Ir a la página"
          aria-valuetext={stepLabel}
          className="slider slider-ribbon"
          style={{ '--value': `${(book.step / lastStep) * 100}%` } as CSSProperties}
        />

        <button
          type="button"
          onClick={() => book.turn('next')}
          disabled={book.step === lastStep}
          aria-label="Página siguiente"
          className={ARROW_BUTTON}
        >
          <ChevronRight size={24} aria-hidden="true" />
        </button>
      </nav>

      <p className="sr-only" aria-live="polite">
        {stepLabel}
      </p>

      <AlbumLightbox
        entries={entries}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
        onVideoPlay={onVideoPlay}
      />
    </div>
  );
}
