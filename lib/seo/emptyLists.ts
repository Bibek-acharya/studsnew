const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

/** True only when the API answered and said there is nothing to list. */
export async function isAdmissionLevelEmpty(level: string): Promise<boolean> {
  try {
    const res = await fetch(
      `${API_BASE}/api/v1/admissions/published/institutions?level=${encodeURIComponent(level)}&page=1&limit=1`,
      { next: { revalidate: 300 } },
    );
    if (!res.ok) return false;
    const json = await res.json();
    return (json?.data?.pagination ?? json?.pagination)?.total === 0;
  } catch {
    return false;
  }
}

export async function hasNoEntrances(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/entrances`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page: 1, pageSize: 1 }),
      next: { revalidate: 300 },
    });
    return res.ok && (await res.json())?.data?.total === 0;
  } catch {
    return false;
  }
}
