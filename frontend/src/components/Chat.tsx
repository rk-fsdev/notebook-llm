import { useEffect, useRef, useState } from "react";
import api, { ChatMessage, ChatResponse, UploadedFileMeta, RoomOverview } from "../lib/api";
import ConfirmDialog from "./ConfirmDialog";

type Message = { id: string; role: "user" | "assistant"; content: string; citations?: ChatResponse["citations"]; };

export default function Chat({
  roomId,
  files,
  totalDocs
}: {
  roomId: string;
  files: UploadedFileMeta[];
  totalDocs: number;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [overview, setOverview] = useState<RoomOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const hasSelectedSources = files.length > 0;
  const hasAnySources = totalDocs > 0;
  const selectedCount = files.length;

  const suggRef = useRef<HTMLDivElement | null>(null);
  const chatListRef = useRef<HTMLDivElement | null>(null);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const [showScrollEnd, setShowScrollEnd] = useState(false);
  function updateScrollHint() {
    const el = chatListRef.current;
    if (!el) return;
    const distance = el.scrollHeight - (el.scrollTop + el.clientHeight);
    setShowScrollEnd(distance > 60); // show when not near bottom
  }
  function scrollToEnd() {
    const el = chatListRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setShowScrollEnd(false);
  }
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!menuOpen) return;
      const el = menuWrapRef.current;
      if (el && !el.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);
  function advanceSuggestions() {
    const el = suggRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth - 4;
    const step = Math.min(260, Math.round(max / 3)); // approximate card width + gap
    const target = Math.max(el.scrollLeft + step, max);
    el.scrollTo({ left: target, behavior: "smooth" });
  }
  function backSuggestions() {
    const el = suggRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth - 4;
    const step = Math.min(260, Math.round(max / 3));
    let prev = Math.min(0, el.scrollLeft - step);
    el.scrollTo({ left: prev, behavior: "smooth" });
  }
  // Load history on mount/room change
  useEffect(() => {
    (async () => {
      try {
        const hist = (await api.history(roomId)) as ChatMessage[];
        const mapped: Message[] = hist.map((h) => ({
          id: h.id,
          role: h.role,
          content: h.content,
          citations: h.citations
        }));
        setMessages(mapped);
      } catch {
        // ignore
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // Load overview when any sources available
  useEffect(() => {
    (async () => {
      if (!hasAnySources) {
        setOverview(null);
        setSuggestions([]);
        setOverviewLoading(false);
        return;
      }
      setOverviewLoading(true);
      try {
        const ov = await api.overview(roomId);
        console.log("overview", ov);
        setOverview(ov);
        if (ov.followups && ov.followups.length) {
          setSuggestions((curr) => (curr.length ? curr : ov.followups!.slice(0, 3)));
        }
      } catch {
        // ignore
      } finally {
        setOverviewLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, hasAnySources]);

  async function send() {
    const q = input.trim();
    if (!q || !hasSelectedSources || thinking) return;
    setInput("");
    const userMsg: Message = { id: crypto.randomUUID(), role: "user", content: q };
    setMessages((m) => [...m, userMsg]);
    setThinking(true);
    try {
      const selectedDocIds = files.map((f) => f.id);
      const res = await api.chat(roomId, q, selectedDocIds);
      console.log("chat", res);
      const a: Message = { id: crypto.randomUUID(), role: "assistant", content: res.answer, citations: res.citations };
      setMessages((m) => [...m, a]);
      setSuggestions(res.suggestions?.slice(0, 4) ?? []);
    } finally {
      setThinking(false);
    }
  }

  const listEndRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (listEndRef && listEndRef.current && thinking === true) {
      listEndRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
    }
    // refresh hint when thinking changes
    updateScrollHint();
  }, [thinking]);

  if (!hasAnySources) {
    return (
      <div className="flex h-full flex-col">
        <div className="mb-2 text-sm font-semibold text-white">Chat</div>
        <div className="flex flex-1 items-center justify-center rounded-xl bg-panel/40 ring-1 ring-white/5">
          <div className="text-center">
            <div className="mb-2 text-lg font-medium">Add sources to start chatting</div>
            <div className="text-soft">Upload PDFs or text files on the left panel.</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-semibold text-white">Chat</div>
        <div ref={menuWrapRef} className="relative">
          <button
            className="rounded-md bg-white/5 px-3 py-1.5 text-sm ring-1 ring-white/10 hover:bg-white/10"
            onClick={() => setMenuOpen((v) => !v)}
          >
            ⋮
          </button>
          {menuOpen && (
            <div className="absolute right-0 z-10 mt-2 w-56 rounded-md bg-panel/90 p-1 ring-1 ring-white/10 shadow-lg">
              <button
                className="w-full rounded px-3 py-2 text-left text-sm text-red-300 hover:bg-red-500/10"
                onClick={() => {
                  setMenuOpen(false);
                  setConfirmOpen(true);
                }}
              >
                Delete chat history
              </button>
            </div>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        title="Delete chat history?"
        description="You're about to delete the full chat history for this notebook. This cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        danger
        onCancel={() => setConfirmOpen(false)}
        onConfirm={async () => {
          await api.deleteHistory(roomId);
          setMessages([]);
          setConfirmOpen(false);
        }}
      />
      <div
        ref={chatListRef}
        onScroll={updateScrollHint}
        className="scroll-thin relative flex-1 space-y-4 overflow-y-auto rounded-xl bg-panel/40 p-4 ring-1 ring-white/5"
      >
        {overviewLoading && (
          <div className="mb-2 rounded-2xl bg-black/30 p-5 ring-1 ring-white/10">
            <div className="mb-2 flex items-center gap-3">
              <div className="size-6 rounded-full bg-white/10" />
              <div className="h-5 w-60 rounded bg-white/10 animate-pulse" />
            </div>
            <div className="space-y-2">
              <div className="h-3 w-full rounded bg-white/5 animate-pulse" />
              <div className="h-3 w-11/12 rounded bg-white/5 animate-pulse" />
              <div className="h-3 w-10/12 rounded bg-white/5 animate-pulse" />
              <div className="h-3 w-9/12 rounded bg-white/5 animate-pulse" />
            </div>
          </div>
        )}
        {!overviewLoading && overview && (
          <div className="mb-2 rounded-2xl bg-black/30 p-5 ring-1 ring-white/10">
            <div className="mb-2 flex items-center gap-3">
              <div className="mt-1 flex flex-shrink-0 h-10 w-10 items-center justify-center rounded-full bg-brand/30 ring-1 ring-brand/50 text-lg">
                <span className="leading-none">{overview.emoji ?? "📄"}</span>
              </div>
              <h2 className="text-xl font-semibold text-white">{overview.title}</h2>
            </div>
            <p className="text-soft leading-relaxed">
              {overview.summary?.replace(/<[^>]+>/g, "") ?? ""}
            </p>
          </div>
        )}
        {messages.map((m) => {
          const isUser = m.role === "user";
          return (
            <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[75%] whitespace-pre-wrap rounded-2xl px-4 py-2 ${
                  isUser
                    ? "bg-black/50 text-white ring-1 ring-white/10"
                    : "text-soft"
                }`}
              >
                <div>{m.content}</div>
                {!isUser && m.citations && m.citations.length > 0 && (
                  <div className="mt-3 space-y-2 rounded-md bg-black/20 p-2 text-xs text-soft">
                    <div className="font-semibold text-white/80">Citations</div>
                    {m.citations.map((c, i) => (
                      <div key={i} className="line-clamp-2">
                        <span className="mr-2 rounded bg-white/10 px-1 py-0.5 text-[10px] text-white/80">[{i + 1}]</span>
                        {c.text}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {thinking && (
          <div className="flex justify-start">
            <div className="max-w-[75%] rounded-2xl bg-black/30 px-4 py-2 text-soft ring-1 ring-white/10">
              <div className="flex items-center gap-2">
                <span>Thinking</span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-white/70 [animation-delay:-0.3s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-white/70 [animation-delay:-0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-white/70" />
                </span>
              </div>
            </div>
          </div>
        )}
        <div ref={listEndRef} />
        {showScrollEnd && (
          <button
            onClick={scrollToEnd}
            className="sticky bottom-3 left-1/2 -translate-x-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white shadow-lg shadow-black/40 ring-1 ring-white/10 hover:bg-black/70"
            title="Scroll to latest"
            aria-label="Scroll to latest"
          >
            ⌄
          </button>
        )}
      </div>
      <div className="mt-4 rounded-xl bg-panel/50 p-2 ring-1 ring-white/10">
        <div className="flex items-center gap-2">
          <input
            placeholder={hasAnySources ? "Start typing..." : "Add sources first"}
            className="w-full rounded-lg bg-transparent px-3 py-3 text-white outline-none placeholder:text-soft"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            disabled={!hasSelectedSources || thinking || overviewLoading}
          />
          {/* {hasSelectedSources && ( */}
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-white/10 px-3 py-1 text-xs text-white/90 ring-1 ring-white/15">
              {selectedCount} {selectedCount === 1 ? "source" : "sources"}
            </span>
          {/* // )} */}
          <button
            onClick={send}
            disabled={!hasSelectedSources || !input.trim() || thinking || overviewLoading}
            className="rounded-full bg-white/10 px-3 py-2 text-white ring-1 ring-white/20 hover:bg-white/20 disabled:opacity-50"
            aria-label="Send"
            title="Send"
          >
            ➜
          </button>
        </div>
        {suggestions.length > 0 && (
          <div className="relative mt-2 -mb-2 pb-2">
            <div
              ref={suggRef}
              className="flex gap-3 overflow-x-hidden pr-12"
              role="listbox"
              aria-label="Suggested questions"
            >
              {suggestions.slice(0, 3).map((s, i) => (
                <button
                  key={i}
                  role="option"
                  className={`inline-flex w-72 wrap shrink-0 rounded-2xl border border-white/10 px-4 py-3 text-left text-[13px] leading-snug ${(hasSelectedSources && !overviewLoading) ? "bg-black/20 text-white/90 hover:bg-black/30" : "bg-black/10 text-white/40 cursor-not-allowed"}`}
                  onClick={() => (hasSelectedSources && !overviewLoading) && setInput(s)}
                  title={s}
                  disabled={!hasSelectedSources || overviewLoading}
                >
                  {s}
                </button>
              ))}
            </div>
            <button
              onClick={backSuggestions}
              className={`absolute left-1 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full shadow-lg shadow-black/40 ring-1 ring-white/10 ${(hasSelectedSources && !overviewLoading) ? "bg-black/60 text-white hover:bg-black/70" : "bg-black/30 text-white/40 cursor-not-allowed"}`}
              aria-label="Previous suggestions"
              title="Previous"
              disabled={!hasSelectedSources || overviewLoading}
            >
              ‹
            </button>
            <button
              onClick={advanceSuggestions}
              className={`absolute right-1 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full shadow-lg shadow-black/40 ring-1 ring-white/10 ${(hasSelectedSources && !overviewLoading) ? "bg-black/60 text-white hover:bg-black/70" : "bg-black/30 text-white/40 cursor-not-allowed"}`}
              aria-label="Next suggestions"
              title="Next"
              disabled={!hasSelectedSources || overviewLoading}
            >
              ›
            </button>
          </div>
        )}
      </div>
    </div>
  );
}


