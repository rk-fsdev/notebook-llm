import fetch from "node-fetch";

const OLLAMA_BASE = process.env.OLLAMA_BASE || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "phi3:mini";

export async function generateWithPhi3(prompt: string): Promise<string> {
	// Use Ollama's simple generate endpoint
	const res = await fetch(`${OLLAMA_BASE}/api/generate`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			model: OLLAMA_MODEL,
			prompt,
			stream: false
		})
	});
	if (!res.ok) {
		const t = await res.text();
		throw new Error(`LLM error: ${res.status} ${t}`);
	}
	const data = (await res.json()) as { response: string };
	return data.response;
}


