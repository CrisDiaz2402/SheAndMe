import { useRef, type MouseEvent, type PointerEvent } from 'react';
import {
  detectSwipeAxis,
  shouldCompleteSwipe,
  startsAtScreenEdge,
} from '@presentation/features/album/swipe';
import type { TurnDirection } from './useAlbumBook';

interface PageTurnGestureOptions {
  readonly lift: (direction: TurnDirection) => boolean;
  readonly drag: (direction: TurnDirection, amount: number) => void;
  readonly release: (direction: TurnDirection, isCompleted: boolean) => void;
}

interface Swipe {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  direction: TurnDirection | null;
  amount: number;
  lastX: number;
  lastTime: number;
  velocity: number;
}

/** Turns the sheet along with the finger. Works with touch, pen and mouse. */
export function usePageTurnGesture({ lift, drag, release }: PageTurnGestureOptions) {
  const swipeRef = useRef<Swipe | null>(null);
  const suppressClickRef = useRef(false);

  const finish = (isCompleted: boolean) => {
    const swipe = swipeRef.current;
    swipeRef.current = null;
    if (swipe?.direction) {
      release(swipe.direction, isCompleted);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!event.isPrimary) {
      // A second finger means pinch, not page turn.
      finish(false);
      return;
    }
    suppressClickRef.current = false;
    const isTouch = event.pointerType === 'touch';
    const isZoomed = (window.visualViewport?.scale ?? 1) > 1.01;
    if (event.button !== 0 || isZoomed) return;
    if (isTouch && startsAtScreenEdge(event.clientX, window.innerWidth)) return;

    swipeRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      direction: null,
      amount: 0,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const swipe = swipeRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - swipe.startX;
    if (!swipe.direction) {
      const axis = detectSwipeAxis(deltaX, event.clientY - swipe.startY);
      if (axis === 'pending') return;

      const direction: TurnDirection = deltaX < 0 ? 'next' : 'prev';
      if (axis === 'vertical' || !lift(direction)) {
        swipeRef.current = null;
        return;
      }
      swipe.direction = direction;
      suppressClickRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    const sign = swipe.direction === 'next' ? -1 : 1;
    const elapsed = event.timeStamp - swipe.lastTime;
    if (elapsed > 0) {
      swipe.velocity = (sign * (event.clientX - swipe.lastX)) / elapsed;
      swipe.lastX = event.clientX;
      swipe.lastTime = event.timeStamp;
    }
    swipe.amount = Math.max(0, Math.min(1, (sign * deltaX) / event.currentTarget.clientWidth));
    drag(swipe.direction, swipe.amount);
  };

  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    const swipe = swipeRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    finish(shouldCompleteSwipe(swipe.amount, swipe.velocity));
  };

  const onPointerCancel = () => finish(false);

  /** A drag that starts on a photo must not open it. */
  const onClickCapture = (event: MouseEvent<HTMLElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      event.preventDefault();
      event.stopPropagation();
    }
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture };
}
