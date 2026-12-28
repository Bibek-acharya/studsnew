import type { Metadata } from "next";
import WalletSection from "@/components/user/dashboard/sections/WalletSection";
import { fetchPublicCoinTable } from "@/services/publicCoinTable";

/**
 * `/user/dashboard/coins`. Published prices are read here on the server; the
 * balance is per-user and its token lives in localStorage, so the section reads
 * that on the client. Not indexed: every figure is per-student.
 */
export const metadata: Metadata = {
  title: "Coins",
  robots: { index: false, follow: false },
};

export default async function CoinsPage() {
  return <WalletSection table={await fetchPublicCoinTable()} />;
}
