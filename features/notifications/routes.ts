// Deep-link route mapping: (role, Data.nav) → concrete route (doc 13 §6).
// Backend links arrive interpolated already — this only remaps prefixes and
// translates provider legacy slugs; anything without a real route falls back
// to the role's notifications page.
export type Role = "user" | "institution" | "provider" | "superadmin";

const PROVIDER_DASHBOARD = "/scholarship-provider/dashboard";

// Per-role "no deep link" destinations: the page that shows the inbox.
// Provider/superadmin inboxes are state-based sections of their dashboards.
const ROLE_FALLBACK: Record<Role, string> = {
  user: "/notifications",
  institution: "/institution-zone/dashboard/notifications",
  provider: PROVIDER_DASHBOARD,
  superadmin: "/superadmin/dashboard",
};

// Provider-only legacy nav slugs (doc 13 §6). Provider navigation is
// state-based on the single dashboard page, so all resolve to it.
const PROVIDER_LEGACY_SLUGS = new Set([
  "org-profile",
  "applications",
  "manage-scholarships",
  "sec-dashboard",
  "assign-access",
  "settings",
  "news-directory",
  "events-directory",
  "blog-directory",
  "calendar",
  "interviews",
]);

// Legacy directory slugs shared with the institution zone.
const INSTITUTION_DIRECTORY_ROUTES: Record<string, string> = {
  "news-directory": "/institution-zone/dashboard/news/directory",
  "events-directory": "/institution-zone/dashboard/events/directory",
  "blog-directory": "/institution-zone/dashboard/blogs/directory",
};

// Legacy /user/* paths from the registry whose real pages live under
// /user/dashboard — remapped, user role only.
const USER_LINK_REMAPS: Record<string, string> = {
  "/user/calendar": "/user/dashboard/calendar",
  "/user/counselling": "/user/dashboard/counselling",
  "/user/settings": "/user/dashboard/settings",
};

// Public-template prefixes whose target routes exist in app/ — pass through
// for any role. `/user/dashboard/admit-card` has no real page and is excluded.
const PASS_THROUGH_PREFIXES = [
  "/scholarship-pay/",
  "/campus-forum",
  "/careers",
];

const DEAD_PREFIXES = ["/user/dashboard/admit-card"];

// Old forum notifications stored `/campus-forum/post/<id>`, which has no
// route. The feed now accepts `?post=<id>` and opens/highlights that post.
const FORUM_POST_LINK = /^\/campus-forum\/post\/(\d+)/;

export function resolveRoute(role: Role, link: string): string {
  if (!link) return ROLE_FALLBACK[role];
  const forumPost = link.match(FORUM_POST_LINK);
  if (forumPost) return `/campus-forum?post=${forumPost[1]}`;
  if (role === "provider" && PROVIDER_LEGACY_SLUGS.has(link)) {
    return PROVIDER_DASHBOARD;
  }
  if (role === "institution" && INSTITUTION_DIRECTORY_ROUTES[link]) {
    return INSTITUTION_DIRECTORY_ROUTES[link];
  }
  if (DEAD_PREFIXES.some((p) => link.startsWith(p))) return ROLE_FALLBACK[role];
  const remap = USER_LINK_REMAPS[link];
  if (remap) return role === "user" ? remap : ROLE_FALLBACK[role];
  if (role === "user" && (link === "/user/dashboard" || link.startsWith("/user/dashboard/"))) {
    return link;
  }
  if (PASS_THROUGH_PREFIXES.some((p) => link.startsWith(p))) return link;
  return ROLE_FALLBACK[role];
}

// ---------------------------------------------------------------------------
// Student notifications page: links must never leave /user/dashboard.
// ---------------------------------------------------------------------------
const STUDENT_DASH = "/user/dashboard";

// Folders that exist under app/user/dashboard/ (kept in sync by a test).
const STUDENT_DASH_FOLDERS = new Set([
  "applications",
  "bookmarks",
  "calendar",
  "chat",
  "coins",
  "counselling",
  "faq",
  "mock-tests",
  "model-questions",
  "my-posts",
  "notifications",
  "past-questions",
  "profile",
  "referral",
  "resources",
  "reviews",
  "settings",
  "study-notes",
  "syllabus",
  "video-lectures",
]);

// Exact-path remaps from legacy/public registry links to dashboard pages.
const STUDENT_EXACT: Record<string, string> = {
  "/user/dashboard/admit-card": `${STUDENT_DASH}/applications`,
  "/user/settings": `${STUDENT_DASH}/settings`,
  "/user/security": `${STUDENT_DASH}/settings`,
  "/user/inquiries": `${STUDENT_DASH}/chat`,
  "/user/counselling": `${STUDENT_DASH}/counselling`,
  "/user/calendar": `${STUDENT_DASH}/calendar`,
  "/reviews": `${STUDENT_DASH}/reviews`,
};

// Prefix remaps (path === prefix or starts with prefix + "/").
const STUDENT_PREFIX: [string, string][] = [
  ["/messages", `${STUDENT_DASH}/chat`],
  ["/campus-forum", `${STUDENT_DASH}/my-posts`],
];

const isUnder = (p: string, prefix: string) =>
  p === prefix || p.startsWith(prefix + "/");

/**
 * Resolve a notification link to a page inside the student dashboard, or null
 * (non-clickable) when there is none or the link is unknown/external/unsafe.
 * `data` is accepted for future use and currently ignored.
 */
export function resolveStudentRoute(
  link: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  data?: Record<string, unknown> | null,
): string | null {
  if (typeof link !== "string") return null;
  let s = link.trim();
  const hash = s.indexOf("#");
  if (hash >= 0) s = s.slice(0, hash);
  const q = s.indexOf("?");
  let pathPart = q >= 0 ? s.slice(0, q) : s;
  let query = q >= 0 ? s.slice(q) : "";
  pathPart = pathPart.replace(/\/+$/, "");
  if (!pathPart.startsWith("/") || pathPart.startsWith("//")) return null;
  // Reject schemes, backslashes, encodings, control chars and dot segments.
  if (/[\\%\u0000-\u001f\u007f\s]|:\/\//.test(pathPart)) return null;
  if (pathPart.split("/").some((seg) => seg === "." || seg === "..")) return null;
  // Query is only kept when it cannot smuggle a URL or traversal.
  if (/:\/\/|\.\.|\\|[\u0000-\u001f\u007f\s]/.test(query)) query = "";

  const exact = STUDENT_EXACT[pathPart];
  if (exact) return exact;
  for (const [prefix, target] of STUDENT_PREFIX) {
    if (isUnder(pathPart, prefix)) return target;
  }
  if (pathPart === STUDENT_DASH) return STUDENT_DASH + query;
  if (pathPart.startsWith(STUDENT_DASH + "/")) {
    const folder = pathPart.slice(STUDENT_DASH.length + 1).split("/")[0];
    return STUDENT_DASH_FOLDERS.has(folder) ? pathPart + query : null;
  }
  return null;
}
