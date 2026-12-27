import { BookOpen, Music, Pause, Play, type LucideIcon } from 'lucide-react';
import type { NavigationSection } from '@domain/value-objects/NavigationSection';

interface AlbumNavbarProps {
  readonly brandName: string;
  readonly activeSection: NavigationSection;
  readonly isAudioPlaying: boolean;
  readonly onToggleAudio: () => void;
  readonly onSelectSection: (section: NavigationSection) => void;
  readonly onLogout: () => void;
}

interface NavItem {
  readonly id: NavigationSection;
  readonly label: string;
  readonly icon: LucideIcon;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: 'album', icon: BookOpen, label: 'Álbum' },
  { id: 'music', icon: Music, label: 'Música' },
];

/** Bottom bar on phones, side rail on sideways phones, top bar on larger screens. */
export function AlbumNavbar({
  brandName,
  activeSection,
  isAudioPlaying,
  onToggleAudio,
  onSelectSection,
  onLogout,
}: AlbumNavbarProps) {
  return (
    <header className="cloth flex flex-shrink-0 items-stretch pb-[env(safe-area-inset-bottom)] short:flex-col short:pb-0 short:pl-[env(safe-area-inset-left)] desk:order-first desk:px-6 desk:pb-0">
      <span className="font-pen mr-auto hidden self-center text-4xl text-ink desk:block">
        {brandName}
      </span>

      <nav aria-label="Secciones" className="flex flex-1 short:flex-col desk:flex-none">
        {NAV_ITEMS.map(({ id, icon: Icon, label }) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectSection(id)}
              className={`flex min-h-14 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 border-t-3 px-4 text-sm font-medium transition-colors short:border-t-0 short:border-r-3 desk:flex-row desk:gap-2 desk:border-t-0 desk:border-b-3 desk:text-base ${
                isActive
                  ? 'border-red text-ink'
                  : 'border-transparent text-ink-soft hover:text-ink active:text-ink'
              }`}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={onToggleAudio}
        aria-label={isAudioPlaying ? 'Pausar canción' : 'Reproducir canción'}
        className="flex min-h-14 w-20 cursor-pointer items-center justify-center text-ink"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red transition-colors hover:bg-red-dark">
          {isAudioPlaying ? (
            <Pause size={20} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={20} fill="currentColor" className="translate-x-px" aria-hidden="true" />
          )}
        </span>
      </button>

      <button
        type="button"
        onClick={onLogout}
        className="hidden cursor-pointer px-3 text-base text-ink-soft transition-colors hover:text-ink desk:block"
      >
        Cerrar álbum
      </button>
    </header>
  );
}
