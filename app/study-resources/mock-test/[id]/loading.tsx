export default function MockTestLoading() {
  return (
    <div className="min-h-screen bg-[#F6F7FB] px-3.5 py-4 sm:px-6 sm:py-[30px]">
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-[22px]">
        <div className="h-48 animate-pulse rounded-2xl bg-[#DDE1FF]" />
        <div className="h-72 animate-pulse rounded-[14px] border border-[#E8EAF4] bg-white" />
        <p className="text-center text-sm font-medium text-[#5B6178]">Loading mock test...</p>
      </div>
    </div>
  );
}
