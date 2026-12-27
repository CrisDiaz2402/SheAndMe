import { describe, expect, it } from 'vitest';
import { buildBookSteps, describeStep, positionForStep, stepForPosition } from './bookSteps';

describe('bookSteps', () => {
  it('shows one sheet at a time on phones', () => {
    const steps = buildBookSteps(3, false);
    expect(steps.map((step) => step.right?.kind)).toEqual([
      'cover',
      'page',
      'page',
      'page',
      'back-cover',
    ]);
    expect(steps.every((step) => step.left === null)).toBe(true);
  });

  it('pairs pages on wide screens and leaves room after an odd last page', () => {
    const steps = buildBookSteps(3, true);
    expect(steps).toHaveLength(4);
    expect(steps[2]).toEqual({ left: { kind: 'page', pageIndex: 2 }, right: { kind: 'blank' } });
    expect(steps[3]).toEqual({ left: { kind: 'back-cover' }, right: null });
  });

  it.each([1, 2, 6, 7])('keeps every page in view when the layout changes (%i pages)', (count) => {
    const wideSteps = buildBookSteps(count, true);
    for (let position = 1; position <= count; position += 1) {
      const step = wideSteps[stepForPosition(position, count, true)];
      const visible = [step.left, step.right].flatMap((face) =>
        face?.kind === 'page' ? [face.pageIndex + 1] : [],
      );
      expect(visible).toContain(position);
      expect(stepForPosition(position, count, false)).toBe(position);
    }
    expect(stepForPosition(0, count, true)).toBe(0);
    expect(stepForPosition(count + 1, count, true)).toBe(wideSteps.length - 1);
  });

  it.each([
    [7, true],
    [6, true],
    [7, false],
  ])('round-trips every step (%i pages, wide: %s)', (count, isWide) => {
    buildBookSteps(count, isWide).forEach((_, step) => {
      expect(stepForPosition(positionForStep(step, count, isWide), count, isWide)).toBe(step);
    });
  });

  it('describes where the reader is', () => {
    const wide = buildBookSteps(3, true);
    expect(wide.map((step) => describeStep(step, 3))).toEqual([
      'Portada',
      'Páginas 1 y 2 de 3',
      'Página 3 de 3',
      'Contraportada',
    ]);
  });
});
