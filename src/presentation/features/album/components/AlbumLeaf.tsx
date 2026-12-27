import type { ReactNode } from 'react';

interface AlbumLeafProps {
  readonly index: number;
  readonly front: ReactNode;
  readonly back: ReactNode;
  readonly isFrontVisible: boolean;
  readonly isBackVisible: boolean;
  readonly register: (index: number, element: HTMLElement | null) => void;
}

/** React 18 has no `inert` prop; the attribute keeps hidden sheets out of the tab order. */
function inertUnless(isVisible: boolean): Record<string, string> {
  return isVisible ? {} : { inert: '' };
}

/** One sheet of the book, printed on both sides. `useAlbumBook` sets its angle. */
export function AlbumLeaf({
  index,
  front,
  back,
  isFrontVisible,
  isBackVisible,
  register,
}: AlbumLeafProps) {
  return (
    <div ref={(element) => register(index, element)} className="book-leaf pointer-events-none">
      {front && (
        <div className="book-face pointer-events-auto" {...inertUnless(isFrontVisible)}>
          {front}
        </div>
      )}
      {back && (
        <div className="book-face book-face-back pointer-events-auto" {...inertUnless(isBackVisible)}>
          {back}
        </div>
      )}
    </div>
  );
}
