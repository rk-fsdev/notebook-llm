import { useRef, useState } from "react";
import api from "../lib/api";

export default function UploadPanel({
  roomId,
  onUploaded,
  onStart
}: {
  roomId: string;
  onUploaded: () => void | Promise<void>;
  onStart?: (files: File[]) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setProgress(0);
    try {
      // Simple progress: fake step per file for UI feel similar to the reference
      const list = Array.from(files);
      if (onStart) onStart(list);
      let done = 0;
      const chunk = Math.max(1, Math.floor(100 / list.length));
      await api.uploadFiles(roomId, list);
      done += list.length;
      setProgress(Math.min(100, done * chunk));
      await onUploaded();
    } finally {
      setUploading(false);
      setDragging(false);
      setProgress(100);
      setTimeout(() => setProgress(0), 600);
    }
    // allow selecting the same file again later
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div
      className={`glass relative flex h-48 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center ${dragging ? "border-brand/70 bg-brand/5" : "border-white/10"}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        onFiles(e.dataTransfer.files);
      }}
    >
      <div className="mb-2 text-lg font-medium">Upload sources</div>
      <div className="text-soft text-sm">PDF or text files. Each file will be processed locally.</div>
      <label className="mt-4 inline-flex cursor-pointer items-center rounded-lg bg-brand/20 px-4 py-2 ring-1 ring-brand/50 hover:bg-brand/30">
        <input
          type="file"
          multiple
          className="hidden"
          ref={inputRef}
          onClick={(e) => {
            // reset value so choosing the same file triggers change
            (e.target as HTMLInputElement).value = "";
          }}
          onChange={(e) => onFiles(e.target.files)}
        />
        Choose files
      </label>
      {uploading && (
        <div className="absolute inset-x-0 bottom-0 h-1 overflow-hidden rounded-b-xl bg-white/10">
          <div
            className="h-full bg-brand transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}


