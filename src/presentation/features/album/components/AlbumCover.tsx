import type { Album } from '@domain/entities/Album';

interface FrontCoverProps {
  readonly album: Album;
  readonly onOpen: () => void;
}

export function AlbumFrontCover({ album, onOpen }: FrontCoverProps) {
  return (
    <div className="cloth cloth-hinge relative flex h-full flex-col justify-end gap-6 overflow-y-auto py-8 pr-7 pl-11 short:justify-center short:gap-4 short:py-4">
      <div
        aria-hidden="true"
        className="ribbon-tail absolute top-0 right-8 h-[34%] w-9 short:h-1/2"
      />

      <div className="short:max-w-[70%]">
        <h1 className="font-pen text-[clamp(4.5rem,24vw,7.5rem)] leading-[0.75] text-ink short:text-7xl desk:text-[7rem]">
          {album.title}
        </h1>
        {album.subtitle && <p className="mt-5 text-base text-ink short:mt-3">{album.subtitle}</p>}
        {album.dedication && (
          <p className="font-pen mt-5 max-w-[34ch] text-3xl text-ink short:mt-3 short:max-w-none short:text-[1.7rem]">
            {album.dedication}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="min-h-13 flex-shrink-0 cursor-pointer self-start bg-red px-7 text-base font-semibold text-ink transition-colors hover:bg-red-dark active:bg-red-dark"
      >
        Abrir álbum
      </button>
    </div>
  );
}

interface BackCoverProps {
  readonly onRestart: () => void;
  readonly onOpenMusic: () => void;
  readonly onLogout: () => void;
}

const QUIET_BUTTON =
  'min-h-12 cursor-pointer border border-navy-light px-5 text-base text-ink transition-colors hover:bg-navy-light active:bg-navy-light';

export function AlbumBackCover({ onRestart, onOpenMusic, onLogout }: BackCoverProps) {
  return (
    <div className="cloth cloth-hinge-right flex h-full flex-col justify-end gap-8 overflow-y-auto py-8 pr-11 pl-7 short:flex-row short:items-center short:justify-between short:py-4">
      <p className="font-pen text-6xl leading-[0.8] text-ink short:text-5xl">
        Faltan muchas páginas por llenar juntos
      </p>

      <div className="flex w-full max-w-xs flex-shrink-0 flex-col gap-3">
        <button
          type="button"
          onClick={onRestart}
          className="min-h-12 cursor-pointer bg-red px-5 text-base font-semibold text-ink transition-colors hover:bg-red-dark active:bg-red-dark"
        >
          Volver a la portada
        </button>
        <button type="button" onClick={onOpenMusic} className={QUIET_BUTTON}>
          Escuchar nuestra canción
        </button>
        <button type="button" onClick={onLogout} className={QUIET_BUTTON}>
          Cerrar álbum
        </button>
      </div>
    </div>
  );
}
