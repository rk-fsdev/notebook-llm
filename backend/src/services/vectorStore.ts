import fs from "fs";
import path from "path";
import { EmbeddingRecord, TextChunk } from "../types.js";
import { embedTexts, cosineSimilarity } from "./embeddings.js";
import { indexPath, roomDir } from "./storage.js";

type IndexFile = {
	records: EmbeddingRecord[];
};

export function loadIndex(roomId: string): IndexFile {
	const p = indexPath(roomId);
	if (!fs.existsSync(p)) return { records: [] };
	return JSON.parse(fs.readFileSync(p, "utf-8")) as IndexFile;
}

export function saveIndex(roomId: string, data: IndexFile) {
	const p = indexPath(roomId);
	fs.mkdirSync(path.dirname(p), { recursive: true });
	fs.writeFileSync(p, JSON.stringify(data, null, 2), "utf-8");
}

export async function addChunks(roomId: string, chunks: TextChunk[]) {
	const index = loadIndex(roomId);
	const vectors = await embedTexts(chunks.map((c) => c.text));
	for (let i = 0; i < chunks.length; i++) {
		const c = chunks[i];
		index.records.push({
			id: `${c.docId}:${c.chunkId}`,
			vector: vectors[i],
			metadata: { docId: c.docId, chunkId: c.chunkId, text: c.text },
		});
	}
	saveIndex(roomId, index);
}

export function removeDoc(roomId: string, docId: string) {
	const index = loadIndex(roomId);
	index.records = index.records.filter((r) => r.metadata.docId !== docId);
	saveIndex(roomId, index);
}

export function searchSimilar(
	roomId: string,
	queryVector: number[],
	topK = 5,
	allowedDocIds?: Set<string>
) {
	const index = loadIndex(roomId);
	const pool = allowedDocIds
		? index.records.filter((r) => allowedDocIds.has(r.metadata.docId))
		: index.records;
	const scored = pool.map((r) => ({
		record: r,
		score: cosineSimilarity(queryVector, r.vector),
	}));
	scored.sort((a, b) => b.score - a.score);
	return scored.slice(0, topK);
}


