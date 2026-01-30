import { useState } from "react";
import api from "../lib/api";

export default function SuggestedActions({ roomId }: { roomId: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [onSpeaking, setOnSpeaking] = useState(false);

  async function run(type: "summary" | "faq" | "study_guide") {
    speechSynthesis.cancel();
    setOnSpeaking(false);
    setBusy(type);
    try {
      const res = await api.suggested(roomId, type);
      setText(res.text.trim());
    } finally {
      setBusy(null);
    }
  }

  function speak() {
    if (!text) return;
    if (!onSpeaking) {
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.02;
      utter.onend = () => setOnSpeaking(false);
      utter.onerror = () => setOnSpeaking(false);
      speechSynthesis.cancel();
      speechSynthesis.speak(utter);
      setOnSpeaking(true);
    } else {
      speechSynthesis.cancel();
      setOnSpeaking(false);
    }
  }

  return (
    <div className="rounded-xl bg-panel/40 p-4 ring-1 ring-white/5">
      <div className="mb-3 flex flex-col items-start justify-between">
        <div className="font-semibold mb-2">Suggested actions</div>
        <div className="flex justify-between w-full items-center">
          <div className="flex gap-2">
            <button onClick={() => run("summary")} className="rounded-md bg-white/5 px-3 py-1.5 text-sm hover:bg-white/10 disabled:opacity-50" disabled={!!busy}>
              {busy === "summary" ? "Generating..." : "Summary"}
            </button>
            <button onClick={() => run("faq")} className="rounded-md bg-white/5 px-3 py-1.5 text-sm hover:bg-white/10 disabled:opacity-50" disabled={!!busy}>
              {busy === "faq" ? "Generating..." : "FAQ"}
            </button>
            <button onClick={() => run("study_guide")} className="rounded-md bg-white/5 px-3 py-1.5 text-sm hover:bg-white/10 disabled:opacity-50" disabled={!!busy}>
              {busy === "study_guide" ? "Generating..." : "Study Guide"}
            </button>
          </div>
          {text && <button
            onClick={speak}
            disabled={!text}
            title={onSpeaking ? "Stop audio" : "Audio overview"}
            className="rounded-full bg-brand/20 p-2 text-white ring-1 ring-brand/50 hover:bg-brand/30 disabled:opacity-50"
          >
            {onSpeaking ? "⏹" : "🔊"}
          </button>}
        </div>
      </div>
      <div className="relative rounded-md bg-black/20 p-3">
        <div className="scroll-thin max-h-48 overflow-auto whitespace-pre-wrap text-sm text-soft pr-10">
          {text || "Run an action to generate content based on your sources."}
        </div>
      </div>
    </div>
  );
}


