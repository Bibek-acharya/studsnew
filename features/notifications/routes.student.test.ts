import fs from "fs";
import path from "path";
import { resolveRoute, resolveStudentRoute } from "./routes";
import { STUDENT_REGISTRY_LINKS } from "./studentLinks.fixture";

const DASH = "/user/dashboard";
const dashboardDir = path.resolve(__dirname, "../../app/user/dashboard");
const folders = fs
  .readdirSync(dashboardDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

describe("resolveStudentRoute mapping", () => {
  const cases: [string, string | null][] = [
    ["/user/dashboard", DASH],
    ["/user/dashboard/", DASH],
    ["/user/dashboard/applications", `${DASH}/applications`],
    ["/user/dashboard/bookmarks", `${DASH}/bookmarks`],
    ["/user/dashboard/coins", `${DASH}/coins`],
    ["/user/dashboard/faq", `${DASH}/faq`],
    ["/user/dashboard/referral", `${DASH}/referral`],
    ["/user/dashboard/resources", `${DASH}/resources`],
    ["/user/dashboard/applications/", `${DASH}/applications`],
    ["/user/dashboard/applications/5", `${DASH}/applications/5`],
    ["/user/dashboard/applications?tab=2", `${DASH}/applications?tab=2`],
    ["/user/dashboard/applications#top", `${DASH}/applications`],
    ["  /user/dashboard/coins  ", `${DASH}/coins`],
    ["/user/dashboard/admit-card", `${DASH}/applications`],
    ["/user/settings", `${DASH}/settings`],
    ["/user/security", `${DASH}/settings`],
    ["/user/inquiries", `${DASH}/chat`],
    ["/messages/42", `${DASH}/chat`],
    ["/user/counselling", `${DASH}/counselling`],
    ["/user/calendar", `${DASH}/calendar`],
    ["/reviews", `${DASH}/reviews`],
    ["/campus-forum", `${DASH}/my-posts`],
    ["/campus-forum?post=12", `${DASH}/my-posts`],
    ["/campus-forum/post/12", `${DASH}/my-posts`],
    ["/scholarship-pay/some-slug", null],
    ["/followers", null],
    ["/careers", null],
    ["/projectshiksha", null],
    ["/user/dashboard/unknown", null],
    ["/unknown", null],
    ["/Reviews", null],
    ["/User/Dashboard", null],
  ];
  it.each(cases)("%j -> %j", (input, expected) => {
    expect(resolveStudentRoute(input)).toBe(expected);
  });
});

describe("resolveStudentRoute safety", () => {
  const nulls: unknown[] = [
    "",
    "   ",
    undefined,
    null,
    42,
    {},
    "http://evil.example/x",
    "https://evil.example/x",
    "//evil.example",
    "javascript:alert(1)",
    "mailto:a@b.c",
    "/user/dashboard/../../etc",
    "/user/dashboard/%2e%2e/x",
    "relative/path",
    "\\\\evil.example",
  ];
  it.each(nulls.map((v) => [v]))("%j -> null", (v) => {
    expect(resolveStudentRoute(v as string)).toBeNull();
  });

  it("is safe for hostile/odd inputs", () => {
    const hostile = [
      "", " ", "/", "//", "///x", "http://a", "HTTPS://a", "javascript:x",
      "data:text/html,x", "/user/dashboard/../x", "/user/dashboard/applications/../../x",
      "/user/dashboard?next=http://evil.example", "/user/dashboard?x=../../y",
      "/user/dashboard\\..\\x", "/user/dashboard/%2e%2e/%2e%2e", "/\\evil.example",
      "/user/dashboard/applications#//evil", "\u0000/user/dashboard", "/user/dashboard\n//evil",
      "/messages/../../x", "/campus-forum/../x", "vbscript:x", "/user/dashboard/chat?u=//e",
    ];
    for (const input of hostile) {
      const out = resolveStudentRoute(input);
      if (out === null) continue;
      expect(out.startsWith(DASH)).toBe(true);
      expect(out).not.toContain("://");
      expect(out).not.toContain("..");
      expect(out.startsWith("//")).toBe(false);
    }
  });
});

describe("STUDENT_REGISTRY_LINKS", () => {
  const sample = (l: string) =>
    l
      .replace("{{.post_id}}", "12")
      .replace("{{.conversation_id}}", "42")
      .replace("{{.slug}}", "some-slug");
  const templated = STUDENT_REGISTRY_LINKS.filter((l) => l !== "{{.link}}");

  it("has 23 entries", () => {
    expect(STUDENT_REGISTRY_LINKS).toHaveLength(23);
  });

  it.each(templated.map((l) => [l]))("%s stays in the dashboard", (l) => {
    const out = resolveStudentRoute(sample(l));
    if (out === null) return;
    expect(out.startsWith(DASH)).toBe(true);
    const pathOnly = out.split(/[?#]/)[0];
    if (pathOnly !== DASH) {
      const folder = pathOnly.slice(DASH.length + 1).split("/")[0];
      expect(folders).toContain(folder);
    }
  });

  it("handles the dynamic {{.link}} template", () => {
    expect(resolveStudentRoute("/user/dashboard/applications")).toBe(`${DASH}/applications`);
    for (const bad of ["https://evil.example", "//evil.example", "javascript:1", "/nope", ""]) {
      expect(resolveStudentRoute(bad)).toBeNull();
    }
  });
});

describe("resolveRoute unchanged", () => {
  it("keeps existing behaviour", () => {
    expect(resolveRoute("user", "")).toBe("/notifications");
    expect(resolveRoute("user", "/user/settings")).toBe("/user/dashboard/settings");
    expect(resolveRoute("user", "/campus-forum/post/7")).toBe("/campus-forum?post=7");
    expect(resolveRoute("user", "/user/dashboard/admit-card")).toBe("/notifications");
    expect(resolveRoute("provider", "calendar")).toBe("/scholarship-provider/dashboard");
  });
});
