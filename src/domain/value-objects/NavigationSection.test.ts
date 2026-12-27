import { describe, expect, it } from 'vitest';
import { sanitizeRedirectPath, sectionFromPathname } from './NavigationSection';

describe('NavigationSection', () => {
  it('maps valid album routes and falls back unknown or removed routes to album', () => {
    expect(sectionFromPathname('/album')).toBe('album');
    expect(sectionFromPathname('/music')).toBe('music');
    expect(sectionFromPathname('/home')).toBe('album');
    expect(sectionFromPathname('/memories')).toBe('album');
    expect(sectionFromPathname('/messages')).toBe('album');
    expect(sectionFromPathname('/gallery')).toBe('album');
    expect(sectionFromPathname('/unknown')).toBe('album');
  });

  it('allows only /album and /music in sanitizeRedirectPath', () => {
    expect(sanitizeRedirectPath('/album')).toBe('/album');
    expect(sanitizeRedirectPath('/music')).toBe('/music');
  });

  it('blocks removed routes, open redirects, and invalid values', () => {
    expect(sanitizeRedirectPath('/home')).toBe('/album');
    expect(sanitizeRedirectPath('/memories')).toBe('/album');
    expect(sanitizeRedirectPath('/messages')).toBe('/album');
    expect(sanitizeRedirectPath('/gallery')).toBe('/album');
    expect(sanitizeRedirectPath('//evil.com')).toBe('/album');
    expect(sanitizeRedirectPath('https://evil.com')).toBe('/album');
    expect(sanitizeRedirectPath('/\\evil.com')).toBe('/album');
    expect(sanitizeRedirectPath('javascript:alert(1)')).toBe('/album');
    expect(sanitizeRedirectPath(null)).toBe('/album');
  });
});
