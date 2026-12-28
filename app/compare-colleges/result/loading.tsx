export default function Loading() {
  return (
    <div role="status" aria-label="Loading comparison" className="px-3 xs:px-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-350 flex-col gap-5 pb-28 pt-6 motion-safe:animate-pulse">
        <div className="h-9 w-[45%] rounded-lg bg-[#e5e7eb]" />
        <div className="h-[170px] rounded-xl bg-[#eef0f5]" />
        <div className="h-12 rounded-lg bg-[#e5e7eb]" />
        <div className="h-[280px] rounded-xl bg-[#eef0f5]" />
      </div>
    </div>
  );
}
