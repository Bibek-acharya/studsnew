import {
  formatResourceDate,
  pickPopularNotes,
  resourceFileType,
} from "@/components/studyResources/studyResourcesLandingFormat";
import type { StudyResource } from "@/services/studyResourcesApi";

function note(overrides: Partial<StudyResource>): StudyResource {
  return {
    id: 1,
    title: "A note",
    description: "",
    resource_type: "study-notes",
    course: "BCA",
    year: "2081",
    file_name: "note.pdf",
    file_url: "/uploads/note.pdf",
    file_size: 1024,
    mime_type: "application/pdf",
    downloads: 0,
    created_at: "2026-11-28T10:00:00Z",
    ...overrides,
  };
}

describe("pickPopularNotes", () => {
  test("ranks the best rated first, then by review count", () => {
    const picked = pickPopularNotes([
      note({ id: 1, rating: 4.2, reviews: 5, downloads: 900 }),
      note({ id: 2, rating: 4.8, reviews: 2, downloads: 10 }),
      note({ id: 3, rating: 4.8, reviews: 9, downloads: 1 }),
    ]);

    expect(picked.map((item) => item.id)).toEqual([3, 2, 1]);
  });

  test("orders by downloads, not by the API's date order", () => {
    const picked = pickPopularNotes([
      note({ id: 1, downloads: 10 }),
      note({ id: 2, downloads: 300 }),
      note({ id: 3, downloads: 50 }),
    ]);

    expect(picked.map((item) => item.id)).toEqual([2, 3, 1]);
  });

  test("keeps only the requested number of cards", () => {
    const many = Array.from({ length: 8 }, (_, index) =>
      note({ id: index + 1, downloads: index }),
    );

    expect(pickPopularNotes(many)).toHaveLength(5);
    expect(pickPopularNotes(many, 2)).toHaveLength(2);
  });

  test("equal counts keep the server's order", () => {
    const picked = pickPopularNotes([
      note({ id: 7, downloads: 5 }),
      note({ id: 8, downloads: 5 }),
    ]);

    expect(picked.map((item) => item.id)).toEqual([7, 8]);
  });

  test("does not mutate the input", () => {
    const input = [note({ id: 1, downloads: 1 }), note({ id: 2, downloads: 9 })];
    pickPopularNotes(input);

    expect(input.map((item) => item.id)).toEqual([1, 2]);
  });
});

describe("formatResourceDate", () => {
  test("renders a readable date", () => {
    expect(formatResourceDate("2026-11-28T10:00:00Z")).toBe("Nov 28, 2026");
  });

  test("an unparseable or missing date renders nothing", () => {
    expect(formatResourceDate("not a date")).toBe("");
    expect(formatResourceDate("")).toBe("");
    expect(formatResourceDate(undefined)).toBe("");
  });
});

describe("resourceFileType", () => {
  test("uses the file extension", () => {
    expect(resourceFileType(note({ file_name: "paper.PDF" }))).toBe("PDF");
    expect(resourceFileType(note({ file_name: "notes.docx" }))).toBe("DOCX");
  });

  test("falls back to the MIME subtype when the name has no extension", () => {
    expect(
      resourceFileType(
        note({ file_name: "no-extension", mime_type: "application/pdf" }),
      ),
    ).toBe("PDF");
  });

  test("says FILE when there is nothing to go on", () => {
    expect(
      resourceFileType(note({ file_name: "", mime_type: "" })),
    ).toBe("FILE");
  });
});
