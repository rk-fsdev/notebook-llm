import { useEffect, useState } from "react";

export default function ConfirmDialog({
  open,
  title = "Are you sure?",
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  danger = false,
  input = false,
  defaultValue = "",
  placeholder,
  onConfirm,
  onCancel
}: {
  open: boolean;
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  input?: boolean;
  defaultValue?: string;
  placeholder?: string;
  onConfirm: (value?: string) => void | Promise<void>;
  onCancel: () => void | Promise<void>;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  useEffect(() => {
    if (open) setValue(defaultValue ?? "");
  }, [open, defaultValue]);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!open) return;
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
      />
      <div className="relative w-full max-w-md rounded-xl bg-panel p-5 ring-1 ring-white/10 shadow-xl">
        <div className="mb-2 text-lg font-semibold text-white">{title}</div>
        {description && (
          <div className="mb-4 text-sm text-soft">{description}</div>
        )}
        {input && (
          <input
            autoFocus
            className="mb-4 w-full rounded-md bg-white/5 px-3 py-2 text-sm text-white ring-1 ring-white/10 placeholder:text-soft focus:outline-none focus:ring-white/20"
            value={value}
            placeholder={placeholder}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onConfirm(value.trim());
            }}
          />
        )}
        <div className="flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="rounded-md bg-white/5 px-3 py-1.5 text-sm ring-1 ring-white/10 hover:bg-white/10"
          >
            {cancelText}
          </button>
          <button
            onClick={() => onConfirm(input ? value.trim() : undefined)}
            className={`rounded-md px-3 py-1.5 text-sm ring-1 hover:opacity-90 ${
              danger
                ? "bg-red-500/20 text-red-200 ring-red-500/40"
                : "bg-brand/20 text-white ring-brand/40"
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}


