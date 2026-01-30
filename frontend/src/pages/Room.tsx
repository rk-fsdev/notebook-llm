import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api, { UploadedFileMeta } from "../lib/api";
import UploadPanel from "../components/UploadPanel";
import Chat from "../components/Chat";
import SuggestedActions from "../components/SuggestedActions";
import PreviewDialog from "../components/PreviewDialog";

export default function Room() {
  const { roomId = "" } = useParams();
  const [files, setFiles] = useState<UploadedFileMeta[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [pending, setPending] = useState<{ id: string; name: string }[]>([]);
  const [sourcesCollapsed, setSourcesCollapsed] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTitle, setPreviewTitle] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);

  async function refresh() {
    const list = await api.listFiles(roomId);
    setFiles(list);
    // Auto-select newly uploaded files; preserve existing selections; drop removed files
    setSelected((prev) => {
      const ids = new Set(list.map((f) => f.id));
      const next: Record<string, boolean> = {};
      // keep previous selections for files that still exist
      for (const id of Object.keys(prev)) {
        if (ids.has(id)) next[id] = prev[id];
      }
      // select any new files by default
      for (const f of list) {
        if (!(f.id in next)) next[f.id] = true;
      }
      // if there were no previous selections at all (first load), they are all set true above
      return next;
    });
    // notify header to refresh room title, in case backend renamed it after overview generation
    window.dispatchEvent(new Event("room-title-updated"));
  }
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const activeFiles = useMemo(
    () => files.filter((f) => selected[f.id]),
    [files, selected]
  );

  async function removeFile(id: string) {
    await api.deleteFile(roomId, id);
    refresh();
  }

  async function openPreview(file: UploadedFileMeta) {
    setPreviewTitle(file.originalName);
    setPreviewText("");
    setPreviewLoading(true);
    setPreviewOpen(true);
    try {
      const r = await api.filePreview(roomId, file.id);
      setPreviewText(r.text || "");
    } finally {
      setPreviewLoading(false);
    }
  }

  return (
    <div className="grid h-full grid-cols-12 gap-6 overflow-hidden">
      <aside className="col-span-12 lg:col-span-4 h-full overflow-auto pr-2 scroll-thin">
        <div className="space-y-4">
          <div className="rounded-xl bg-panel/40 p-4 ring-1 ring-white/5">
            <div className="mb-3 text-sm font-semibold">Sources</div>
            {files.length === 0 && pending.length === 0 && (
              <div className="text-soft text-sm">No sources yet.</div>
            )}
            <div className="space-y-2">
              {files.map((f) => (
                <div key={f.id} className="flex items-center justify-between rounded-md bg-black/20 p-2">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={!!selected[f.id]}
                      onChange={(e) =>
                        setSelected((s) => ({ ...s, [f.id]: e.target.checked }))
                      }
                    />
                    <button
                      className="line-clamp-1 text-left text-sm underline-offset-2 hover:underline"
                      onClick={(e) => {
                        e.preventDefault();
                        openPreview(f);
                      }}
                      title="Preview"
                    >
                      {f.originalName}
                    </button>
                  </label>
                  <button
                    onClick={() => removeFile(f.id)}
                    className="rounded-md bg-red-500/10 px-2 py-1 text-xs text-red-300 ring-1 ring-red-500/30 hover:bg-red-500/20"
                  >
                    Delete
                  </button>
                </div>
              ))}
              {pending.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-md bg-black/20 p-2 opacity-80">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" disabled />
                    <div className="line-clamp-1 text-sm">{p.name}</div>
                  </label>
                  <div className="flex items-center gap-2 text-xs text-soft">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white/60" />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <UploadPanel
            roomId={roomId}
            onStart={(files) =>
              setPending((prev) => [
                ...prev,
                ...files.map((f) => ({ id: crypto.randomUUID(), name: f.name })),
              ])
            }
            onUploaded={async () => {
              await refresh();
              setPending([]);
            }}
          />
          <SuggestedActions roomId={roomId} />
        </div>
      </aside>
      <section className="col-span-12 lg:col-span-8 h-full overflow-hidden">
        <Chat roomId={roomId} files={activeFiles} totalDocs={files.length} />
      </section>
      <PreviewDialog
        open={previewOpen}
        title={previewTitle}
        text={previewText}
        loading={previewLoading}
        onClose={() => setPreviewOpen(false)}
      />
    </div>
  );
}


