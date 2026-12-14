import type { StudyResource } from "@/services/studyResourcesApi";

/**
 * The notes showcase shows the five best rated notes, ties broken by review
 * count and then downloads. Unrated notes sort last, so a brand-new catalogue
 * still fills the section by downloads.
 *
 * A stable sort keeps equal scores in the server's order instead of shuffling
 * them between renders.
 */
export function pickPopularNotes(
  notes: StudyResource[],
  limit = 5,
): StudyResource[] {
  return [...notes]
    .sort(
      (a, b) =>
        (b.rating || 0) - (a.rating || 0) ||
        (b.reviews || 0) - (a.reviews || 0) ||
        (b.downloads || 0) - (a.downloads || 0),
    )
    .slice(0, limit);
}

/**
 * "Nov 28, 2026". An unparseable date renders as an empty string rather than
 * "Invalid Date" - the card drops the line instead of printing a fault.
 */
export function formatResourceDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * The file's own type label: the extension when the name has one, otherwise the
 * MIME subtype, otherwise "FILE". Never guesses - a name without either says
 * FILE rather than inventing "PDF".
 */
export function resourceFileType(resource: StudyResource): string {
  const name = (resource.file_name || "").trim();
  const dot = name.lastIndexOf(".");
  if (dot > -1 && dot < name.length - 1) {
    return name.slice(dot + 1).toUpperCase();
  }
  const subtype = (resource.mime_type || "").split("/").pop()?.trim();
  return (subtype || "FILE").toUpperCase();
}
