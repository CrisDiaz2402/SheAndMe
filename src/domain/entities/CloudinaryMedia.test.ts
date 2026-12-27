import { describe, expect, it } from 'vitest';
import {
  buildImageSrcSet,
  isCloudinaryUrl,
  optimizeCloudinaryImageUrl,
  resolveMediaPreviewUrl,
  resolveVideoPosterUrl,
} from './CloudinaryMedia';

const RAW_IMAGE =
  'https://res.cloudinary.com/dlezkbbxn/image/upload/v1798347238/foto_ejemplo.jpg';
const TRANSFORMED_IMAGE =
  'https://res.cloudinary.com/dlezkbbxn/image/upload/f_auto,q_auto/v1798347238/foto_ejemplo.jpg';
const RAW_VIDEO =
  'https://res.cloudinary.com/dlezkbbxn/video/upload/v1798347238/clip_ejemplo.mp4';

describe('CloudinaryMedia', () => {
  it('validates https res.cloudinary.com URLs strictly', () => {
    expect(isCloudinaryUrl(RAW_IMAGE)).toBe(true);
    expect(isCloudinaryUrl(RAW_VIDEO)).toBe(true);
    expect(isCloudinaryUrl('http://res.cloudinary.com/demo/image/upload/a.jpg')).toBe(false);
    expect(isCloudinaryUrl('https://evil.example/res.cloudinary.com/a.jpg')).toBe(false);
    expect(isCloudinaryUrl('not-a-url')).toBe(false);
  });

  it('adds Cloudinary image optimization transforms only when absent', () => {
    expect(optimizeCloudinaryImageUrl(RAW_IMAGE, 640)).toBe(
      'https://res.cloudinary.com/dlezkbbxn/image/upload/f_auto,q_auto,c_limit,w_640/v1798347238/foto_ejemplo.jpg',
    );
    expect(optimizeCloudinaryImageUrl(TRANSFORMED_IMAGE, 640)).toBe(TRANSFORMED_IMAGE);
    expect(optimizeCloudinaryImageUrl('https://example.com/photo.jpg', 640)).toBe(
      'https://example.com/photo.jpg',
    );
  });

  it('derives a JPEG poster from Cloudinary videos and respects explicit posterUrl', () => {
    expect(resolveVideoPosterUrl({ type: 'video', url: RAW_VIDEO }, 960)).toBe(
      'https://res.cloudinary.com/dlezkbbxn/video/upload/so_0,f_jpg,q_auto,c_limit,w_960/v1798347238/clip_ejemplo.jpg',
    );
    expect(
      resolveVideoPosterUrl({ type: 'video', url: RAW_VIDEO, posterUrl: RAW_IMAGE }, 800),
    ).toBe(
      'https://res.cloudinary.com/dlezkbbxn/image/upload/f_auto,q_auto,c_limit,w_800/v1798347238/foto_ejemplo.jpg',
    );
    expect(
      resolveVideoPosterUrl({ type: 'video', url: 'https://cdn.example.com/a.mp4' }),
    ).toBeUndefined();
    expect(resolveMediaPreviewUrl({ type: 'image', url: RAW_IMAGE }, 540)).toContain('w_540');
  });

  it('builds a srcset only for Cloudinary images it can resize', () => {
    const srcSet = buildImageSrcSet(RAW_IMAGE, [480, 960]);
    expect(srcSet?.split(', ')).toEqual([
      `${optimizeCloudinaryImageUrl(RAW_IMAGE, 480)} 480w`,
      `${optimizeCloudinaryImageUrl(RAW_IMAGE, 960)} 960w`,
    ]);
    expect(buildImageSrcSet(TRANSFORMED_IMAGE, [480, 960])).toBeUndefined();
    expect(buildImageSrcSet('https://example.com/photo.jpg', [480])).toBeUndefined();
  });
});
