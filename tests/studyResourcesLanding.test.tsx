import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import StudyResourcesLanding from "@/components/studyResources/StudyResourcesLanding";
import type { StudyResource } from "@/services/studyResourcesApi";

// The hero search reads the router; the landing test is about markup, so the
// navigation call is stubbed rather than mounted.
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

// The upload button reads the session to decide between the dialog and login.
jest.mock("@/services/AuthContext", () => ({
  useAuth: () => ({ user: null }),
}));

// next/image needs the Next runtime for its optimizer; a plain img keeps the
// static render faithful to the markup contract (src, alt, dimensions).
jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: Record<string, unknown>) => {
    const rest = { ...props };
    delete rest.priority;
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        {...(rest as React.ImgHTMLAttributes<HTMLImageElement>)}
        alt={(rest.alt as string) ?? ""}
      />
    );
  },
}));

const EXPECTED_CATEGORIES = [
  ["Study Notes", "/study-resources/study-notes", "Read notes"],
  ["Past Questions", "/study-resources/past-questions", "View papers"],
  ["Model Questions", "/study-resources/model-questions", "Practice now"],
  ["Syllabus", "/study-resources/syllabus", "View syllabus"],
  ["Video Lectures", "/study-resources/video-lectures", "Watch now"],
  ["Mock Test", "/study-resources/mock-test", "Try now"],
];

function resource(overrides: Partial<StudyResource>): StudyResource {
  return {
    id: 1,
    title: "A resource",
    description: "",
    resource_type: "study-notes",
    course: "BCA",
    year: "2081",
    file_name: "resource.pdf",
    file_url: "/uploads/resource.pdf",
    file_size: 2.4 * 1024 * 1024,
    mime_type: "application/pdf",
    downloads: 0,
    created_at: "2026-11-28T10:00:00Z",
    ...overrides,
  };
}

const NOTES = [
  resource({
    id: 1,
    title: "Mechanics and Waves Complete Notes",
    course: "Physics",
    downloads: 12,
  }),
  resource({
    id: 2,
    title: "Organic Chemistry Quick Revision",
    course: "Chemistry",
    downloads: 300,
  }),
];

const VIDEOS = [
  resource({
    id: 9,
    title: "Newton's Laws of Motion Explained",
    resource_type: "video-lectures",
    course: "Physics",
    duration_seconds: 2535,
    views: 42,
  }),
];

function renderLanding(
  props: { notes?: StudyResource[]; videos?: StudyResource[] } = {},
) {
  return renderToStaticMarkup(
    <StudyResourcesLanding
      notes={props.notes ?? NOTES}
      videos={props.videos ?? VIDEOS}
    />,
  );
}

describe("study resources landing", () => {
  test("renders the hero with the prototype's headline", () => {
    const html = renderLanding();

    expect(html).toContain("Study Smarter,");
    expect(html).toContain("Score Higher");
    expect(html).toContain("Notes. Past papers. Study guides. Quizzes.");
    expect(html).toContain("Your all-in-one study hub");
  });

  test("the hero search takes a keyword, a level and a faculty", () => {
    const html = renderLanding();

    expect(html).toContain('role="search"');
    expect(html).toContain("Subject or keyword");
    expect(html).toContain('aria-label="Level or class"');
    expect(html).toContain("All levels");
    expect(html).toContain('aria-label="Faculty"');
    expect(html).toContain("All faculties");
  });

  test("every collection is reachable from the page", () => {
    const html = renderLanding();

    EXPECTED_CATEGORIES.forEach(([label]) => {
      expect(html).toContain(label);
    });
  });

  test("renders the six collection cards with the prototype's action copy", () => {
    const html = renderLanding();

    EXPECTED_CATEGORIES.forEach(([label, href, action]) => {
      expect(html).toContain(`href="${href}"`);
      expect(html).toContain(label);
      expect(html).toContain(action);
    });
  });

  test("the content column is the site width, padded on phones and flush at full width", () => {
    const html = renderLanding();
    const containers = [...html.matchAll(/class="([^"]*max-w-350[^"]*)"/g)];

    expect(containers.length).toBeGreaterThan(0);
    containers.forEach(([, classes]) => {
      // Phones get a gutter (the design pads 16px); it is dropped at xl.
      expect(classes).toMatch(/(^|\s)px-4(\s|$)/);
      expect(classes).toContain("xl:px-0");
      expect(classes).not.toContain("max-w-[1200px]");
    });
  });

  test("keeps the site font: no Poppins is loaded", () => {
    const html = renderLanding();

    expect(html).not.toContain("Poppins");
    expect(html).not.toContain("poppins");
    expect(html).not.toContain("font-poppins");
  });

  test("popular notes come from real data, most downloaded first", () => {
    const html = renderLanding();

    expect(html).toContain("Popular Subject Notes");
    expect(html).toContain("Organic Chemistry Quick Revision");
    expect(html).toContain("Mechanics and Waves Complete Notes");
    expect(html).toContain("Physics");
    expect(html).toContain("2.4 MB");
    expect(html.indexOf("Organic Chemistry")).toBeLessThan(
      html.indexOf("Mechanics and Waves"),
    );
  });

  test("the notes section is absent when the collection is empty or failed", () => {
    const html = renderLanding({ notes: [] });

    expect(html).not.toContain("Popular Subject Notes");
  });

  test("video lectures come from real data with their runtime", () => {
    const html = renderLanding();

    expect(html).toContain("Focused lessons you can revisit at your own pace.");
    expect(html).toContain("Newton&#x27;s Laws of Motion Explained");
    // 2535 seconds is 42:15, formatted by the shared video helper.
    expect(html).toContain("42:15");
  });

  test("the video section is absent when the collection is empty or failed", () => {
    const html = renderLanding({ videos: [] });

    expect(html).not.toContain(
      "Focused lessons you can revisit at your own pace.",
    );
  });
});

test("both Upload notes calls to action open the upload dialog instead of a contact page", () => {
  const html = renderLanding();
  expect(html).not.toContain('href="/contact-us"');
  expect((html.match(/<button[^>]*>\s*Upload notes/g) ?? []).length).toBe(2);
});
