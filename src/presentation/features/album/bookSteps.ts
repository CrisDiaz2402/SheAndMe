/** What is printed on one side of a sheet. */
export type BookFace =
  | { readonly kind: 'cover' }
  | { readonly kind: 'page'; readonly pageIndex: number }
  | { readonly kind: 'blank' }
  | { readonly kind: 'back-cover' };

/**
 * What you see with the book resting at one point. Phones show one sheet at a
 * time, always in `right`; wide screens show both halves of the open book.
 */
export interface BookStep {
  readonly left: BookFace | null;
  readonly right: BookFace | null;
}

/** 0 is the cover, 1..pageCount the pages and pageCount + 1 the back cover. */
export type BookPosition = number;

const COVER: BookFace = { kind: 'cover' };
const BACK_COVER: BookFace = { kind: 'back-cover' };
const BLANK: BookFace = { kind: 'blank' };

export function buildBookSteps(pageCount: number, isWide: boolean): readonly BookStep[] {
  const steps: BookStep[] = [{ left: null, right: COVER }];

  for (let index = 0; index < pageCount; index += isWide ? 2 : 1) {
    const page: BookFace = { kind: 'page', pageIndex: index };
    if (!isWide) {
      steps.push({ left: null, right: page });
      continue;
    }
    const hasNext = index + 1 < pageCount;
    steps.push({ left: page, right: hasNext ? { kind: 'page', pageIndex: index + 1 } : BLANK });
  }

  steps.push(isWide ? { left: BACK_COVER, right: null } : { left: null, right: BACK_COVER });
  return steps;
}

/** Keeps the same page in view when the layout switches between one and two sheets. */
export function stepForPosition(
  position: BookPosition,
  pageCount: number,
  isWide: boolean,
): number {
  const bounded = Math.max(0, Math.min(position, pageCount + 1));
  if (!isWide) {
    return bounded;
  }
  const lastStep = Math.ceil(pageCount / 2) + 1;
  return bounded > pageCount ? lastStep : Math.ceil(bounded / 2);
}

export function positionForStep(step: number, pageCount: number, isWide: boolean): BookPosition {
  if (!isWide || step <= 0) {
    return Math.max(0, Math.min(step, pageCount + 1));
  }
  return Math.min(step * 2 - 1, pageCount + 1);
}

export function describeStep(step: BookStep, pageCount: number): string {
  const faces = [step.left, step.right];
  if (faces.some((face) => face?.kind === 'cover')) return 'Portada';
  if (faces.some((face) => face?.kind === 'back-cover')) return 'Contraportada';

  const numbers = faces.flatMap((face) => (face?.kind === 'page' ? [face.pageIndex + 1] : []));
  return numbers.length > 1
    ? `Páginas ${numbers.join(' y ')} de ${pageCount}`
    : `Página ${numbers[0]} de ${pageCount}`;
}
