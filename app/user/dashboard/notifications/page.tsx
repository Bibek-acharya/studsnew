import NotificationsPage from "@/components/user/dashboard/notifications/NotificationsPage";

export const metadata = {
  title: "Notifications",
};

// The student inbox lives inside the dashboard layout; the shared
// NotificationsProvider in that layout keeps the sidebar badge and bell in sync.
export default function Page() {
  return <NotificationsPage />;
}
