/**
 * Skeleton for the invite page: hero, the share and email cards, the invites
 * list, so the layout does not jump when the page arrives.
 */
export default function ReferralLoading() {
  return (
    <div className="space-y-5" data-testid="referral-skeleton">
      <div>
        <div className="h-7 w-44 animate-pulse rounded-md bg-gray-100" aria-hidden="true" />
        <div className="mt-2 h-4 w-72 animate-pulse rounded bg-gray-100" aria-hidden="true" />
      </div>

      <div className="h-56 animate-pulse rounded-md border border-gray-200 bg-white" aria-hidden="true" />
      <div className="h-20 animate-pulse rounded-md border border-gray-200 bg-white" aria-hidden="true" />
      <div className="h-48 animate-pulse rounded-md border border-gray-200 bg-white" aria-hidden="true" />
    </div>
  );
}
