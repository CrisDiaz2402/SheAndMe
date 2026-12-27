import { describe, expect, it } from 'vitest';
import { detectSwipeAxis, shouldCompleteSwipe, startsAtScreenEdge } from './swipe';

describe('swipe', () => {
  it('waits for a clear direction before acting', () => {
    expect(detectSwipeAxis(5, 3)).toBe('pending');
    expect(detectSwipeAxis(-40, 10)).toBe('horizontal');
    expect(detectSwipeAxis(10, 40)).toBe('vertical');
  });

  it('treats a slanted scroll as vertical, however far it travels', () => {
    expect(detectSwipeAxis(60, 58)).toBe('vertical');
    expect(detectSwipeAxis(-60, 200)).toBe('vertical');
  });

  it('leaves the screen edges to the system gestures', () => {
    expect(startsAtScreenEdge(10, 390)).toBe(true);
    expect(startsAtScreenEdge(380, 390)).toBe(true);
    expect(startsAtScreenEdge(195, 390)).toBe(false);
  });

  it('completes on distance or on a quick flick, and gives way when flicked back', () => {
    expect(shouldCompleteSwipe(0.5, 0)).toBe(true);
    expect(shouldCompleteSwipe(0.2, 0.05)).toBe(false);
    expect(shouldCompleteSwipe(0.1, 0.8)).toBe(true);
    expect(shouldCompleteSwipe(0.7, -0.8)).toBe(false);
    expect(shouldCompleteSwipe(0, 0.8)).toBe(false);
  });
});
