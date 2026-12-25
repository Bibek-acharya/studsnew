/** Plain text of at most `max` characters that ends on a full sentence. */
export function metaDescription(body: string, fallback: string, max = 155): string {
  const text = body.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  let result = "";
  for (const sentence of text.match(/[^.!?।]+[.!?।]+(?=\s|$)/g) ?? []) {
    if ((result + sentence).length > max) break;
    result += sentence;
  }
  // A lone short sentence says too little; the written fallback reads better.
  return result.trim().length >= 50 ? result.trim() : fallback;
}
