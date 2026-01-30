export function splitIntoChunks(text: string, targetSize = 1000): string[] {
	const sentences = text.split(/(?<=[\.\!\?])\s+/);
	const chunks: string[] = [];
	let current = "";
	for (const s of sentences) {
		if ((current + " " + s).trim().length > targetSize && current) {
			chunks.push(current.trim());
			current = s;
		} else {
			current = (current + " " + s).trim();
		}
	}
	if (current) chunks.push(current.trim());
	return chunks;
}


