import { embedTexts } from "./embeddings.js";
import { searchSimilar } from "./vectorStore.js";
import { ChatResponse, Citation } from "../types.js";
import { generateWithPhi3 } from "./llm.js";

export async function answerWithRag(roomId: string, question: string, selectedDocIds?: string[]): Promise<ChatResponse> {
	// 1) embed query
	const [queryVector] = await embedTexts([question]);
	// 2) retrieve
	const allow = selectedDocIds && selectedDocIds.length ? new Set(selectedDocIds) : undefined;
	const top = searchSimilar(roomId, queryVector, 6, allow);
	const context = top.map((t, i) => `Source[${i + 1}] (${t.record.metadata.docId}:${t.record.metadata.chunkId})\n${t.record.metadata.text}`).join("\n\n");
	// 3) build strict prompt
	const prompt = [
		"You are a source-grounded assistant. Use ONLY the provided sources to answer.",
		"Do NOT use any external knowledge. If the sources do not contain the answer, say you don't have enough information.",
		"Always include citations in the format [n] where n is the source number used.",
		"After answering, generate up to 3 short follow-up questions relevant to the conversation.",
		"Output STRICT JSON with the following shape:",
		'{ "answer": "<answer text with citations>", "followups": ["q1","q2","q3"] }',
		"",
		"Question:",
		question,
		"",
		"Sources:",
		context,
		"",
		"JSON:"
	].join("\n");
	const raw = await generateWithPhi3(prompt);
	const parsed = parseAnswerJson(raw);
	const answer = (parsed.answer ?? raw).trim();
	const suggestions = parsed.followups?.filter((s) => typeof s === "string").slice(0, 3);
	// 4) build citations (best-effort: attach all retrieved)
	const citations: Citation[] = top.slice(0, 4).map((t) => ({
		docId: t.record.metadata.docId,
		chunkId: t.record.metadata.chunkId,
		text: t.record.metadata.text
	}));
	return { answer: answer.trim(), citations, suggestions };
}

export async function generateSuggested(roomId: string, type: "summary" | "faq" | "study_guide"): Promise<string> {
	const questionByType: Record<typeof type, string> = {
		summary: "Create a concise, well-structured summary of the material.",
		faq: "Create a list of 6-10 Frequently Asked Questions and brief answers.",
		study_guide: "Create a short study guide with key points and takeaways."
	} as const;
	const [qVec] = await embedTexts([questionByType[type]]);
	const top = searchSimilar(roomId, qVec, 12);
	const context = top.map((t) => t.record.metadata.text).join("\n\n");
	const prompt = [
		"You are a source-grounded assistant. Using ONLY the following context, produce the requested artifact.",
		"Do not invent facts. Keep it concise and helpful.",
		`Task: ${questionByType[type]}`,
		"",
		"Context:",
		context,
		"",
		"Output:"
	].join("\n");
	return generateWithPhi3(prompt);
}

function parseAnswerJson(text: string): { answer?: string; followups?: string[] } {
	// Prefer fenced code block
	const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
	let core = fenced ? fenced[1] : text;
	// Get outermost braces
	const s = core.indexOf("{");
	const e = core.lastIndexOf("}");
	core = s >= 0 && e > s ? core.slice(s, e + 1) : core;
	// Normalize quotes/spaces/trailing commas
	core = core
		.replace(/[\u201C\u201D]/g, '"')
		.replace(/[\u2018\u2019]/g, "'")
		.replace(/\u00A0/g, " ")
		.replace(/,\s*([}\]])/g, "$1");
	// Try JSON.parse, possibly twice if first parse returns a string
	try {
		const first = JSON.parse(core);
		if (typeof first === "string") {
			try {
				return JSON.parse(first);
			} catch {
				// fall through to regex
			}
		} else {
			return first as any;
		}
	} catch {
		// fall through
	}
	// Best-effort regex extraction
	const aMatch = core.match(/"answer"\s*:\s*"([\s\S]*?)"/i);
	const fMatch = core.match(/"followups"\s*:\s*\[([\s\S]*?)\]/i);
	const result: { answer?: string; followups?: string[] } = {};
	if (aMatch) result.answer = aMatch[1];
	if (fMatch) {
		const items = Array.from(fMatch[1].matchAll(/"([\s\S]*?)"/g)).map((m) => m[1]);
		result.followups = items;
	}
	return result;
}


