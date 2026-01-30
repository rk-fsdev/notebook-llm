import fetch from "node-fetch";

const OLLAMA_BASE = process.env.OLLAMA_BASE || "http://localhost:11434";
const OLLAMA_EMBED_MODEL =
	process.env.OLLAMA_EMBED_MODEL || "nomic-embed-text";

export async function embedTexts(texts: string[]): Promise<number[][]> {
	if (texts.length === 0) return [];
	const vectors: number[][] = [];
	for (const t of texts) {
		const res = await fetch(`${OLLAMA_BASE}/api/embeddings`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				model: OLLAMA_EMBED_MODEL,
				prompt: t
			})
		});
		if (!res.ok) {
			const err = await res.text();
			throw new Error(
				`Embeddings error (${res.status}): ${err.slice(0, 200)}`
			);
		}
		const data = (await res.json()) as { embedding: number[] };
		vectors.push(data.embedding);
	}
	return vectors;
}

export function cosineSimilarity(a: number[], b: number[]) {
	let dot = 0;
	let na = 0;
	let nb = 0;
	for (let i = 0; i < a.length; i++) {
		dot += a[i] * b[i];
		na += a[i] * a[i];
		nb += b[i] * b[i];
	}
	return dot / (Math.sqrt(na) * Math.sqrt(nb) + 1e-8);
}


