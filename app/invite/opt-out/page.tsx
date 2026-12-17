import type { Metadata } from "next";
import OptOutClient from "./OptOutClient";

// The link in the email carries a signed token, so the page is kept out of
// search results and sends no referrer onwards.
export const metadata: Metadata = {
  title: "Stop invite emails",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function OptOutPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  return <OptOutClient token={typeof token === "string" ? token : ""} />;
}
