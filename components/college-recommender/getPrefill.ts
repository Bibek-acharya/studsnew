import { cookies } from "next/headers";
import { fromProfile } from "./steps";

/** The answers a signed-in student's profile already gives. */
export async function getPrefill(fields?: Parameters<typeof fromProfile>[2]) {
  try {
    const token = (await cookies()).get("token")?.value;
    if (!token) return {};
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
    const res = await fetch(`${apiUrl}/api/v1/profile/recommendation-context`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return {};
    const { data } = await res.json();
    return fromProfile(data?.educationEntries ?? [], data?.preferences?.preferences?.fields, fields);
  } catch {
    return {}; // The questions work without a profile.
  }
}
