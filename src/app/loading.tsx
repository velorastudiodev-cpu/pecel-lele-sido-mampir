export default function RootLoading() {
  return (
    <div className="min-h-screen bg-bg px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="h-12 w-48 rounded-2xl bg-surface-warm" />
        <div className="h-52 w-full rounded-3xl bg-surface-warm" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-56 rounded-2xl bg-surface-warm" />
          <div className="h-56 rounded-2xl bg-surface-warm" />
          <div className="h-56 rounded-2xl bg-surface-warm" />
        </div>
      </div>
    </div>
  );
}
