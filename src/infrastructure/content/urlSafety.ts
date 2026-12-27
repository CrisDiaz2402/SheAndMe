export function isSafeAssetUrl(rawUrl: string): boolean {
  const url = rawUrl.trim();
  if (url.length === 0) {
    return false;
  }

  if (url.startsWith('/')) {
    return !url.startsWith('//') && !url.includes('\\');
  }

  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
