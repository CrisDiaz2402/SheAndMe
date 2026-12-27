import { useAlbum } from '@presentation/hooks/useAlbum';
import { ErrorBanner } from '@presentation/shared/components/ErrorBanner';
import { LoadingScreen } from '@presentation/shared/components/LoadingScreen';
import { AlbumBook } from '../components/AlbumBook';

interface AlbumViewProps {
  readonly isActive: boolean;
  readonly onOpenMusic: () => void;
  readonly onLogout: () => void;
  readonly onVideoPlay: () => void;
}

export function AlbumView({ isActive, onOpenMusic, onLogout, onVideoPlay }: AlbumViewProps) {
  const { album, isLoading, error, reload } = useAlbum();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (error || !album) {
    return (
      <ErrorBanner
        title="No se pudo abrir el álbum"
        message={error ?? 'No se encontró información en el archivo del álbum.'}
        onRetry={reload}
      />
    );
  }

  return (
    <AlbumBook
      album={album}
      isActive={isActive}
      onOpenMusic={onOpenMusic}
      onLogout={onLogout}
      onVideoPlay={onVideoPlay}
    />
  );
}
