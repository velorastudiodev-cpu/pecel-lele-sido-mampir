export default function PesanLoading() {
  return (
    <div className="min-h-screen bg-bg px-4 py-5 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="h-16 w-full rounded-2xl bg-charcoal/15" />
        <div className="flex gap-2">
          <div className="h-10 w-24 rounded-full bg-surface-warm" />
          <div className="h-10 w-28 rounded-full bg-surface-warm" />
          <div className="h-10 w-24 rounded-full bg-surface-warm" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-60 rounded-2xl bg-surface-warm" />
          <div className="h-60 rounded-2xl bg-surface-warm" />
          <div className="h-60 rounded-2xl bg-surface-warm" />
        </div>
      </div>
    </div>
  );
}
