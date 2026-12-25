// Our own uploads are the only remote files the Next image optimizer is relied
// on for; anything else keeps its URL so an unlisted host cannot break it.
const UPLOADS = /^https:\/\/(?:ai|api)\.studsphere\.com\/uploads\/(?!.*\.(?:svg|gif)(?:\?|$))/i;

export const isOptimizable = (src: string | null | undefined): boolean => !!src && UPLOADS.test(src);

/** `width` must be one of Next's device or image sizes. Also works for CSS backgrounds. */
export function optimizedImage(src: string, width: 384 | 640 | 828 | 1200 | 1920): string {
  return isOptimizable(src) ? `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75` : src;
}
