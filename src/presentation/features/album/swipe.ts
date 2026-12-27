export type SwipeAxis = 'pending' | 'horizontal' | 'vertical';

const AXIS_LOCK_PX = 8;
const HORIZONTAL_BIAS = 1.3;
const SYSTEM_EDGE_PX = 24;
const COMPLETE_AT_PROGRESS = 0.35;
const FLICK_PX_PER_MS = 0.4;

/** Waits for a clear intent, so scrolling a page at a slant never turns it. */
export function detectSwipeAxis(deltaX: number, deltaY: number): SwipeAxis {
  const horizontal = Math.abs(deltaX);
  const vertical = Math.abs(deltaY);
  if (Math.max(horizontal, vertical) < AXIS_LOCK_PX) {
    return 'pending';
  }
  return horizontal > vertical * HORIZONTAL_BIAS ? 'horizontal' : 'vertical';
}

/** Phones reserve the screen edges for their own back and forward gestures. */
export function startsAtScreenEdge(clientX: number, screenWidth: number): boolean {
  return clientX < SYSTEM_EDGE_PX || clientX > screenWidth - SYSTEM_EDGE_PX;
}

/**
 * Decides whether a released swipe goes through. `progress` runs from 0 to 1 and
 * `velocity` is in px/ms; both are positive in the direction of the swipe.
 */
export function shouldCompleteSwipe(progress: number, velocity: number): boolean {
  if (velocity <= -FLICK_PX_PER_MS) return false;
  if (velocity >= FLICK_PX_PER_MS) return progress > 0;
  return progress >= COMPLETE_AT_PROGRESS;
}
