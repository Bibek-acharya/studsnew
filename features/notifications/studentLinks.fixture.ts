// Source of truth: studsback/internal/notification/registry_links_test.go
// (the Go test pins the registry's distinct link templates). Update both
// together: when a template is added or changed there, mirror it here so the
// student resolver tests keep covering every link the backend can emit.
export const STUDENT_REGISTRY_LINKS: string[] = [
  "/campus-forum",
  "/campus-forum?post={{.post_id}}",
  "/careers",
  "/followers",
  "/messages/{{.conversation_id}}",
  "/projectshiksha",
  "/reviews",
  "/scholarship-pay/{{.slug}}",
  "/user/calendar",
  "/user/counselling",
  "/user/dashboard",
  "/user/dashboard/admit-card",
  "/user/dashboard/applications",
  "/user/dashboard/bookmarks",
  "/user/dashboard/calendar",
  "/user/dashboard/coins",
  "/user/dashboard/faq",
  "/user/dashboard/referral",
  "/user/dashboard/resources",
  "/user/inquiries",
  "/user/security",
  "/user/settings",
  "{{.link}}",
];
