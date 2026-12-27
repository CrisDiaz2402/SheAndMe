import { useLocation, useNavigate } from 'react-router-dom';
import {
  SECTION_PATHS,
  sectionFromPathname,
  type NavigationSection,
} from '@domain/value-objects/NavigationSection';
import { useDependencies } from '@presentation/context/useDependencies';
import { AlbumView } from '@presentation/features/album/pages/AlbumView';
import { MusicView } from '@presentation/features/music/pages/MusicView';
import { useAudioPlayer } from '@presentation/hooks/useAudioPlayer';
import { AlbumNavbar } from './AlbumNavbar';

interface AlbumShellProps {
  readonly onLogout: () => void;
}

export function AlbumShell({ onLogout }: AlbumShellProps) {
  const { config } = useDependencies();
  const location = useLocation();
  const navigate = useNavigate();
  const activeSection = sectionFromPathname(location.pathname);
  const isAlbumActive = activeSection === 'album';
  const player = useAudioPlayer(config.musicTrack.audioUrl);

  const handleSelectSection = (section: NavigationSection) => {
    navigate(SECTION_PATHS[section]);
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-black short:flex-row-reverse">
      {/* Stays mounted across sections so the song never stops. */}
      <audio ref={player.audioRef} src={config.musicTrack.audioUrl} preload="metadata" />

      <main className="min-h-0 min-w-0 flex-1">
        {/* Kept mounted too, so the book stays open on the same page. */}
        <div className="h-full" hidden={!isAlbumActive}>
          <AlbumView
            isActive={isAlbumActive}
            onOpenMusic={() => handleSelectSection('music')}
            onLogout={onLogout}
            onVideoPlay={player.pause}
          />
        </div>
        {!isAlbumActive && (
          <MusicView track={config.musicTrack} player={player} onLogout={onLogout} />
        )}
      </main>

      <AlbumNavbar
        brandName={config.brandName}
        activeSection={activeSection}
        isAudioPlaying={player.isPlaying}
        onToggleAudio={player.togglePlay}
        onSelectSection={handleSelectSection}
        onLogout={onLogout}
      />
    </div>
  );
}
