export default function OptOutLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4" aria-busy="true">
      <div className="h-48 w-full max-w-[460px] animate-pulse rounded-[14px] bg-gray-100" aria-hidden="true" />
    </div>
  );
}
