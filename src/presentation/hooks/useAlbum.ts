import { useCallback, useEffect, useState } from 'react';
import type { Album } from '@domain/entities/Album';
import { useDependencies } from '@presentation/context/useDependencies';

interface AlbumState {
  readonly album: Album | null;
  readonly isLoading: boolean;
  readonly error: string | null;
}

export function useAlbum() {
  const { useCases } = useDependencies();
  const [reloadCount, setReloadCount] = useState(0);
  const [state, setState] = useState<AlbumState>({
    album: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let isCancelled = false;

    useCases.loadAlbum
      .execute()
      .then((album) => {
        if (!isCancelled) {
          setState({ album, isLoading: false, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          const message =
            error instanceof Error
              ? error.message
              : 'Ocurrió un error inesperado al cargar el álbum.';
          setState({ album: null, isLoading: false, error: message });
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [reloadCount, useCases.loadAlbum]);

  const reload = useCallback(() => {
    setState({ album: null, isLoading: true, error: null });
    setReloadCount((current) => current + 1);
  }, []);

  return {
    album: state.album,
    isLoading: state.isLoading,
    error: state.error,
    reload,
  };
}
