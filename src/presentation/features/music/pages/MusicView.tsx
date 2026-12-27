import type { CSSProperties } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { MusicTrack } from '@domain/entities/MusicTrack';

export interface MusicPlayerController {
  readonly isPlaying: boolean;
  readonly isMuted: boolean;
  readonly currentTime: number;
  readonly duration: number;
  readonly error: string | null;
  readonly togglePlay: () => void;
  readonly toggleMute: () => void;
  readonly seek: (nextTime: number) => void;
}

interface MusicViewProps {
  readonly track: MusicTrack;
  readonly player: MusicPlayerController;
  readonly onLogout: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }
  const wholeSeconds = Math.floor(seconds);
  const mins = Math.floor(wholeSeconds / 60);
  const secs = wholeSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function MusicView({ track, player, onLogout }: MusicViewProps) {
  const hasDuration = player.duration > 0;
  const playedPercent = hasDuration ? (player.currentTime / player.duration) * 100 : 0;

  return (
    <div className="h-full overflow-y-auto bg-red text-ink">
      <div className="mx-auto flex min-h-full max-w-5xl flex-col items-center justify-center gap-4 px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-2 short:flex-row short:gap-8 short:py-2 desk:flex-row desk:gap-16">
        <div
          aria-hidden="true"
          data-playing={player.isPlaying}
          className="record flex aspect-square w-[clamp(6rem,100dvh-31rem,68vw)] flex-shrink-0 items-center justify-center short:w-[min(36vw,74dvh)] desk:w-[min(42vw,60dvh)]"
        >
          <div className="@container relative flex h-[38%] w-[38%] justify-center rounded-full bg-navy text-center">
            <span className="font-pen mt-[10cqw] max-w-[75cqw] text-[17cqw] leading-[0.75]">
              {track.title}
            </span>
            <span className="absolute inset-0 m-auto h-3 w-3 rounded-full bg-red" />
          </div>
        </div>

        <section aria-label="Reproductor" className="w-full max-w-md">
          <h1 className="font-pen text-[clamp(2.75rem,15vw,3.75rem)] leading-[0.8] short:text-5xl desk:text-7xl">
            {track.title}
          </h1>
          <p className="mt-2 text-base">{track.subtitle}</p>
          <p className="font-pen mt-3 text-[1.7rem] short:mt-2 desk:text-3xl">{track.dedication}</p>

          <div className="mt-1">
            <input
              type="range"
              min={0}
              max={hasDuration ? player.duration : 1}
              step={0.5}
              value={hasDuration ? player.currentTime : 0}
              disabled={!hasDuration}
              onChange={(event) => player.seek(Number(event.target.value))}
              aria-label="Avance de la canción"
              aria-valuetext={`${formatTime(player.currentTime)} de ${formatTime(player.duration)}`}
              className="slider"
              style={
                {
                  '--value': `${playedPercent}%`,
                  '--fill': 'var(--color-ink)',
                  '--track': 'rgb(0 0 0 / 0.45)',
                } as CSSProperties
              }
            />
            <div className="-mt-1 flex justify-between text-sm tabular-nums">
              <span>{formatTime(player.currentTime)}</span>
              <span>{formatTime(player.duration)}</span>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={player.toggleMute}
              aria-label={player.isMuted ? 'Activar sonido' : 'Silenciar'}
              className="-ml-3 flex h-12 w-12 cursor-pointer items-center justify-center"
            >
              {player.isMuted ? (
                <VolumeX size={24} aria-hidden="true" />
              ) : (
                <Volume2 size={24} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={player.togglePlay}
              aria-label={player.isPlaying ? 'Pausar canción' : 'Reproducir canción'}
              className="flex h-18 w-18 cursor-pointer items-center justify-center rounded-full bg-black transition-transform active:scale-95"
            >
              {player.isPlaying ? (
                <Pause size={30} fill="currentColor" aria-hidden="true" />
              ) : (
                <Play size={30} fill="currentColor" className="translate-x-0.5" aria-hidden="true" />
              )}
            </button>
            {/* Balances the row so the play button sits in the middle. */}
            <span aria-hidden="true" className="-mr-3 h-12 w-12" />
          </div>

          {player.error && (
            <p role="alert" className="mt-3 bg-black px-4 py-3 text-sm">
              {player.error}
            </p>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="mx-auto mt-1 block min-h-11 cursor-pointer px-4 text-base underline underline-offset-4 desk:hidden"
          >
            Cerrar álbum
          </button>
        </section>
      </div>
    </div>
  );
}
