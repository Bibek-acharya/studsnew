import type { Metadata } from "next";
import EventsPage from "@/components/events/EventsPage";
import { loadEvents } from "@/components/events/loadEvents";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { events, error } = await loadEvents();
  // An empty list is a soft 404 to Google; a failed fetch is not proof of empty.
  return events.length === 0 && !error ? { robots: { index: false, follow: true } } : {};
}

export default async function EventsRoutePage() {
  return <EventsPage initialEvents={(await loadEvents()).events} />;
}
