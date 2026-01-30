import { embedTexts } from "./embeddings.js";
import { searchSimilar } from "./vectorStore.js";
import { generateWithPhi3 } from "./llm.js";
import { readOverview, writeOverview, updateRoomTitle, listFiles } from "./storage.js";

export type RoomOverview = {
  title: string;
  summary: string;
  generatedAt: number;
  followups?: string[];
  emoji?: string;
};

export function loadOverview(roomId: string): RoomOverview | null {
  return readOverview<RoomOverview>(roomId);
}

export async function ensureOverview(roomId: string): Promise<RoomOverview | null> {
  const existing = loadOverview(roomId);
  if (existing) {
    // If old file lacks followups, refresh them and persist
    if (!existing.followups || existing.followups.length === 0 || !existing.emoji) {
      const refreshed = await generateOverview(roomId);
      const merged: RoomOverview = {
        ...existing,
        followups: refreshed.followups ?? existing.followups ?? [],
        emoji: refreshed.emoji ?? existing.emoji
      };
      writeOverview(roomId, merged);
      return merged;
    }
    return existing;
  }
  // only generate if there are files
  if (listFiles(roomId).length === 0) return null;
  const ov = await generateOverview(roomId);
  writeOverview(roomId, ov);
  updateRoomTitle(roomId, ov.title);
  return ov;
}

async function generateOverview(roomId: string): Promise<RoomOverview> {
  const [qVec] = await embedTexts(["Create title and summary with follow-up questions"]);
  const top = searchSimilar(roomId, qVec, 12);
  const context = top.map((t) => t.record.metadata.text).join("\n\n");
  const prompt = [
    "Using ONLY the context, produce:",
    "1) a short title (<= 8 words),",
    "2) a concise 3-5 sentence summary,",
    "3) up to 3 CONCRETE follow-up questions a user might ask next about this material.",
    "",
    "Rules for follow-up questions:",
    "- Must be meaningful, grounded in the content.",
    "- 6–14 words each, no numbering, no placeholders like q1/q2/q3.",
    "- Write them as natural questions ending with a question mark.",
    "",
    'Output strict JSON: {"title": "...", "summary": "...", "followups": ["...", "...", "..."]}',
    "",
    "Context:",
    context,
    "",
    "JSON:"
  ].join("\n");
  const raw = await generateWithPhi3(prompt);
  const parsed = safeJson(raw);
  return {
    title: parsed.title || "Notebook",
    summary: parsed.summary || raw.trim(),
    generatedAt: Date.now(),
    followups: parsed.followups || [],
    emoji: pickEmoji(`${parsed.title ?? ""} ${parsed.summary ?? ""}`)
  };
}

function safeJson(text: string): { title?: string; summary?: string; followups?: string[] } {
  // 1) Prefer fenced code block if present
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  let core = fenced ? fenced[1] : text;
  // 2) Reduce to the outermost {...}
  const s = core.indexOf("{");
  const e = core.lastIndexOf("}");
  core = s >= 0 && e > s ? core.slice(s, e + 1) : core;
  // 3) Normalize quotes and stray characters
  core = core
    .replace(/[\u201C\u201D]/g, '"') // curly double quotes → "
    .replace(/[\u2018\u2019]/g, "'") // curly single quotes → '
    .replace(/\u00A0/g, " ") // NBSP
    .replace(/,\s*([}\]])/g, "$1"); // trailing commas
  // 4) Try regular JSON.parse; if the model returned a JSON string, parse twice
  try {
    const first = JSON.parse(core);
    if (typeof first === "string") {
      try {
        return JSON.parse(first);
      } catch {
        // fallthrough to regex extraction below
      }
    } else {
      return first as any;
    }
  } catch {
    // fallthrough to regex extraction
  }
  // 5) Best-effort extraction via regex
  const tMatch = core.match(/"title"\s*:\s*"([\s\S]*?)"/i);
  const sMatch = core.match(/"summary"\s*:\s*"([\s\S]*?)"/i);
  const fMatch = core.match(/"followups"\s*:\s*\[([\s\S]*?)\]/i);
  const result: { title?: string; summary?: string; followups?: string[] } = {};
  if (tMatch) result.title = tMatch[1];
  if (sMatch) result.summary = sMatch[1];
  if (fMatch) {
    result.followups = Array.from(fMatch[1].matchAll(/"([\s\S]*?)"/g)).map((m) => m[1]);
  }
  return result;
}

function pickEmoji(text: string): string {
  const t = text.toLowerCase();
  const rules: Array<{ k: RegExp; e: string }> = [
    { k: /\b(ai|artificial intelligence|llm|model|transformer)\b/, e: "🤖" },
    { k: /\bpython\b/, e: "🐍" },
    { k: /\bbusiness|strategy|leadership|value|roi\b/, e: "💼" },
    { k: /\bdata|analytics|statistics|metric\b/, e: "📊" },
    { k: /\bscience|research|study|paper\b/, e: "🔬" },
    { k: /\bdesign|ui|ux|visual\b/, e: "🎨" },
    { k: /\bcode|program|software|developer\b/, e: "🧑‍💻" },
    { k: /\beducation|guide|lesson|study guide\b/, e: "📚" },
    { k: /\bsecurity|privacy|risk|governance\b/, e: "🛡️" },
    { k: /\bhealth|medical|biology\b/, e: "🧬" }
  ];
  for (const r of rules) {
    if (r.k.test(t)) return r.e;
  }
  // deterministic fallback based on hash
  const fallbacks = ["📄", "🗂️", "📘", "📗", "📙", "📕", "📝", "🔖"];
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
  return fallbacks[h % fallbacks.length];
}


