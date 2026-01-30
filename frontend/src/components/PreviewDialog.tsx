export default function PreviewDialog({
  open,
  title,
  text,
  loading,
  onClose,
}: {
  open: boolean;
  title: string;
  text: string;
  loading: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative mx-4 w-full max-w-3xl rounded-xl bg-panel p-5 ring-1 ring-white/10 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="text-lg font-semibold text-white">{title}</div>
          <button
            onClick={onClose}
            className="rounded-md bg-white/10 px-2 py-1 text-sm ring-1 ring-white/10 hover:bg-white/15"
          >
            Close
          </button>
        </div>
        <div className="h-[60vh] overflow-auto rounded-md bg-black/20 p-3 text-sm text-soft ring-1 ring-white/10">
          {loading ? (
            <div className="space-y-2">
              <div className="h-3 w-11/12 animate-pulse rounded bg-white/10" />
              <div className="h-3 w-10/12 animate-pulse rounded bg-white/10" />
              <div className="h-3 w-9/12 animate-pulse rounded bg-white/10" />
              <div className="h-3 w-11/12 animate-pulse rounded bg-white/10" />
              <div className="h-3 w-8/12 animate-pulse rounded bg-white/10" />
            </div>
          ) : (
            <pre className="whitespace-pre-wrap">{text}</pre>
          )}
        </div>
      </div>
    </div>
  );
}


