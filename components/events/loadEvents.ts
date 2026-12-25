import { fetchPublicEvents } from "@/services/eventApi";

/** Events from both sources. Runs on the server and in the browser. */
export async function loadEvents(): Promise<{ events: any[]; error: string | null }> {
  let error: string | null = null;
  let allEvents: any[] = [];

  try {
    const result = await fetchPublicEvents({ limit: 50 });
    allEvents = result.events || [];
  } catch (err) {
    error = (err as Error).message || "Unable to load events.";
  }

  try {
    const API_BASE =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
    const instRes = await fetch(
      `${API_BASE}/api/v1/institutions/public/events?page=1&limit=20`,
    );
    const instData = await instRes.json();
    const instEvents = instData?.data?.events || [];
    allEvents = [
      ...allEvents,
      ...instEvents.map((e: any) => ({
        id: `inst-${e.id}`,
        title: e.name || e.title,
        excerpt: e.short_desc || "",
        description: e.description || "",
        category: e.event_type || e.category || "Event",
        image: e.image_url || "",
        organizer: e.organized_by || "",
        location: e.location || "",
        date: e.start_date
          ? new Date(e.start_date).toLocaleDateString()
          : "",
        time: e.start_date
          ? new Date(e.start_date).toLocaleTimeString()
          : "",
        registrationFee: "",
        interested: 0,
        published: true,
        created_at: e.created_at,
      })),
    ];
  } catch {
    // Institution events fetch failed silently
  }
  return { events: allEvents, error };
}
