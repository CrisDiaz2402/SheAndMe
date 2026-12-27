import type { AlbumPage } from '@domain/entities/Album';
import { AlbumPhotoFrame } from './AlbumPhotoFrame';

interface AlbumPageSheetProps {
  readonly page: AlbumPage;
  readonly side: 'left' | 'right';
  readonly onOpenMedia: (globalIndex: number) => void;
}

const FULL_SIZES = '(min-width: 1024px) 45vw, 95vw';
const HALF_SIZES = '(min-width: 1024px) 24vw, 50vw';
/** Placed by hand, not by a machine: each spot on the sheet leans its own way. */
const TILTS = ['tilt-left', 'tilt-right', 'tilt-right', 'tilt-left'];

export function AlbumPageSheet({ page, side, onOpenMedia }: AlbumPageSheetProps) {
  const itemCount = page.items.length;
  const details = [page.place, page.date].filter(Boolean).join(', ');

  return (
    <article
      className={`card-paper flex h-full flex-col gap-3 overflow-y-auto px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-5 short:flex-row-reverse short:gap-6 desk:px-8 desk:py-7 ${
        side === 'left' ? 'book-gutter-left' : 'book-gutter-right'
      }`}
    >
      <div className="flex-shrink-0 short:flex short:w-2/5 short:flex-col short:justify-center">
        <h2 className="font-pen text-[2.5rem] text-ink desk:text-5xl">{page.title}</h2>
        {(details || page.totalParts > 1) && (
          <p className="mt-1.5 text-sm text-ink-soft">
            {details}
            {page.totalParts > 1 && (
              <span className="block">
                Parte {page.part} de {page.totalParts}
              </span>
            )}
          </p>
        )}
        {page.caption && (
          <p className="font-pen mt-4 hidden text-3xl text-ink short:block">{page.caption}</p>
        )}
      </div>

      <div className="print-area min-h-44 flex-1 short:min-h-0">
        <div className="print-layout" data-count={itemCount}>
          {page.items.map((item, index) => (
            <div key={`${page.key}-${index}`} className="print-slot">
              <AlbumPhotoFrame
                media={item}
                fallbackAlt={itemCount > 1 ? `${page.title}, ${index + 1}` : page.title}
                sizes={itemCount > 1 ? HALF_SIZES : FULL_SIZES}
                tiltClass={itemCount > 1 ? TILTS[index % TILTS.length] : ''}
                onOpen={() => onOpenMedia(page.mediaOffset + index)}
              />
            </div>
          ))}
        </div>
      </div>

      {page.caption && (
        <p className="font-pen flex-shrink-0 text-3xl text-ink short:hidden">{page.caption}</p>
      )}
    </article>
  );
}

export function AlbumBlankSheet() {
  return (
    <div className="card-paper book-gutter-right flex h-full items-center justify-center p-8 text-center">
      <p className="font-pen text-4xl text-ink-soft">Aquí va el próximo recuerdo</p>
    </div>
  );
}
