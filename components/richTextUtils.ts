const NO_BREAK_TOKEN = /\S*[-–—]\S*/g;

export function normalizeRichTextText(text: string): string {
  return text.replace(/\u00a0/g, " ");
}

export function findNoBreakTextTokens(text: string): string[] {
  return (text.match(NO_BREAK_TOKEN) ?? []).map((token) =>
    token.replace(/[.,!?;:]+$/, ""),
  );
}

/**
 * Authors type addresses without a scheme (`www.nec.gov.np`, `info@mec.gov.np`),
 * which browsers resolve as pages on this site and Google reports as soft 404s.
 */
export function addLinkSchemes(html: string): string {
  return html.replace(/(<a\b[^>]*?\shref=")\s*([^"]*?)\s*"/gi, (match, start: string, href: string) => {
    if (/^[^\s/@:?#]+@[^\s/@:?#]+\.[a-z]{2,}$/i.test(href)) return `${start}mailto:${href}"`;
    if (/^(?:www\.[^\s/]+|(?:[a-z0-9-]+\.)+(?:com|np|org|edu|net|gov|io|info))(?:[/?#:]|$)/i.test(href)) {
      return `${start}https://${href}"`;
    }
    return match;
  });
}
