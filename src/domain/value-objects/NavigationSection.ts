export const NAVIGATION_SECTIONS = ['album', 'music'] as const;

export type NavigationSection = (typeof NAVIGATION_SECTIONS)[number];

export const SECTION_PATHS: Record<NavigationSection, string> = {
  album: '/album',
  music: '/music',
};

export const ALLOWED_PROTECTED_PATHS: readonly string[] = Object.values(SECTION_PATHS);

export function sectionFromPathname(pathname: string): NavigationSection {
  const match = NAVIGATION_SECTIONS.find((section) => SECTION_PATHS[section] === pathname);
  return match ?? 'album';
}

export function sanitizeRedirectPath(candidate: unknown): string {
  if (typeof candidate !== 'string') {
    return SECTION_PATHS.album;
  }
  return ALLOWED_PROTECTED_PATHS.includes(candidate) ? candidate : SECTION_PATHS.album;
}
