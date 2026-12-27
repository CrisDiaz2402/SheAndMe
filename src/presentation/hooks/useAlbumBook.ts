import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  buildBookSteps,
  positionForStep,
  stepForPosition,
  type BookPosition,
  type BookStep,
} from '@presentation/features/album/bookSteps';
import { useMediaQuery } from './useMediaQuery';

const WIDE_QUERY = '(min-width: 1024px) and (min-height: 560px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const FULL_TURN_MS = 620;
const MIN_TURN_MS = 180;
/** A lone sheet is gone once it stands edge-on; in an open book it lands on the other side. */
const SINGLE_TURN_DEGREES = 95;
const WIDE_TURN_DEGREES = 180;
const PERSPECTIVE_PX = 2200;
const MAX_SHADE = 0.55;

export type TurnDirection = 'next' | 'prev';

interface LiveState {
  step: number;
  /** Sheet in the air, if any. Turning it fully leads from step `leaf` to `leaf + 1`. */
  leaf: number | null;
  progress: number;
  frame: number | null;
  landsOn: 0 | 1;
}

/** Share of the book's width it must move to look centred while closed. */
function centringShift(step: BookStep | undefined, isWide: boolean): number {
  if (!isWide || !step) return 0;
  if (!step.left) return -25;
  return step.right ? 0 : 25;
}

function easeOut(value: number): number {
  return 1 - (1 - value) ** 3;
}

/**
 * Runs the book. Sheet angles are written straight to the DOM on every frame so
 * a page can follow the finger without re-rendering React.
 */
export function useAlbumBook(pageCount: number, isBlocked: boolean) {
  const isWide = useMediaQuery(WIDE_QUERY);
  const isMotionReduced = useMediaQuery(REDUCED_MOTION_QUERY);

  const [position, setPosition] = useState<BookPosition>(0);

  const steps = useMemo(() => buildBookSteps(pageCount, isWide), [pageCount, isWide]);
  const step = stepForPosition(position, pageCount, isWide);

  const stageRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const leavesRef = useRef(new Map<number, HTMLElement>());
  const live = useRef<LiveState>({ step: 0, leaf: null, progress: 0, frame: null, landsOn: 0 });

  const registerLeaf = useCallback((index: number, element: HTMLElement | null) => {
    if (element) {
      leavesRef.current.set(index, element);
    } else {
      leavesRef.current.delete(index);
    }
  }, []);

  const paint = useCallback(() => {
    const { step: restingStep, leaf: airborne, progress } = live.current;
    const degrees = isWide ? WIDE_TURN_DEGREES : SINGLE_TURN_DEGREES;

    leavesRef.current.forEach((element, index) => {
      const isAirborne = index === airborne;
      const turned = isAirborne ? progress : index < restingStep ? 1 : 0;
      element.style.transform =
        turned === 0 ? 'none' : `perspective(${PERSPECTIVE_PX}px) rotateY(${-turned * degrees}deg)`;
      element.style.zIndex = String(
        isAirborne ? steps.length + 1 : turned === 1 ? index : steps.length - index,
      );
      element.style.visibility = !isWide && turned === 1 ? 'hidden' : 'visible';
      element.style.setProperty('--shade', String(Math.sin(turned * Math.PI) * MAX_SHADE));
    });

    if (bookRef.current) {
      const from = centringShift(steps[airborne ?? restingStep], isWide);
      const to = airborne === null ? from : centringShift(steps[airborne + 1], isWide);
      const shift = from + (to - from) * progress;
      bookRef.current.style.transform = shift === 0 ? 'none' : `translateX(${shift}%)`;
    }
  }, [isWide, steps]);

  const stopFrame = useCallback(() => {
    if (live.current.frame !== null) {
      cancelAnimationFrame(live.current.frame);
      live.current.frame = null;
    }
  }, []);

  const restAt = useCallback(
    (nextStep: number) => {
      stopFrame();
      const hasMoved = nextStep !== live.current.step;
      live.current.step = nextStep;
      live.current.leaf = null;
      live.current.progress = 0;
      if (hasMoved) {
        // The control that was pressed may be on a sheet that is no longer in view.
        if (bookRef.current?.contains(document.activeElement)) {
          stageRef.current?.focus({ preventScroll: true });
        }
        setPosition(positionForStep(nextStep, pageCount, isWide));
      }
      paint();
    },
    [isWide, pageCount, paint, stopFrame],
  );

  /** Lands a sheet that is still in the air, so quick taps are never lost. */
  const settle = useCallback(() => {
    const { leaf, landsOn, frame } = live.current;
    if (leaf !== null && frame !== null) {
      restAt(leaf + landsOn);
    }
  }, [restAt]);

  const lift = useCallback(
    (direction: TurnDirection): boolean => {
      settle();
      const { step: from } = live.current;
      const leaf = direction === 'next' ? from : from - 1;
      if (leaf < 0 || leaf >= steps.length - 1) {
        return false;
      }
      live.current.leaf = leaf;
      live.current.progress = direction === 'next' ? 0 : 1;
      return true;
    },
    [settle, steps.length],
  );

  const land = useCallback(
    (landsOn: 0 | 1) => {
      const { leaf, progress: startProgress } = live.current;
      if (leaf === null) return;

      const distance = Math.abs(landsOn - startProgress);
      if (isMotionReduced || distance === 0) {
        restAt(leaf + landsOn);
        return;
      }

      stopFrame();
      live.current.landsOn = landsOn;
      const duration = Math.max(MIN_TURN_MS, FULL_TURN_MS * distance);
      const startedAt = performance.now();
      const advance = (now: number) => {
        const elapsed = Math.min(1, Math.max(0, (now - startedAt) / duration));
        if (elapsed === 1) {
          restAt(leaf + landsOn);
          return;
        }
        live.current.progress = startProgress + (landsOn - startProgress) * easeOut(elapsed);
        paint();
        live.current.frame = requestAnimationFrame(advance);
      };
      live.current.frame = requestAnimationFrame(advance);
    },
    [isMotionReduced, paint, restAt, stopFrame],
  );

  const turn = useCallback(
    (direction: TurnDirection) => {
      if (lift(direction)) {
        land(direction === 'next' ? 1 : 0);
      }
    },
    [land, lift],
  );

  /** `amount` runs from 0 to 1 in the direction of the drag. */
  const drag = useCallback(
    (direction: TurnDirection, amount: number) => {
      if (live.current.leaf === null || isMotionReduced) return;
      live.current.progress = direction === 'next' ? amount : 1 - amount;
      paint();
    },
    [isMotionReduced, paint],
  );

  const release = useCallback(
    (direction: TurnDirection, isCompleted: boolean) => {
      land((direction === 'next') === isCompleted ? 1 : 0);
    },
    [land],
  );

  const goToStep = useCallback(
    (target: number) => restAt(Math.max(0, Math.min(target, steps.length - 1))),
    [restAt, steps.length],
  );

  // A new layout has other sheets: drop any turn in progress before repainting.
  useLayoutEffect(() => {
    stopFrame();
    live.current.leaf = null;
    live.current.progress = 0;
    return stopFrame;
  }, [steps, stopFrame]);

  useLayoutEffect(() => {
    live.current.step = step;
    paint();
  }, [paint, step]);

  useEffect(() => {
    if (isBlocked) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === 'ArrowRight') turn('next');
      if (event.key === 'ArrowLeft') turn('prev');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isBlocked, turn]);

  return {
    steps,
    step,
    isWide,
    stageRef,
    bookRef,
    registerLeaf,
    turn,
    lift,
    drag,
    release,
    goToStep,
  };
}
