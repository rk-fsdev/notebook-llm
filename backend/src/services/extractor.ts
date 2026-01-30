import fs from "fs";
import path from "path";
import pdf from "pdf-parse";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function extractTextFromFile(filePath: string, mime: string) {
	const ext = path.extname(filePath).toLowerCase();
	if (mime.includes("pdf") || ext === ".pdf") {
		const data = await pdf(fs.readFileSync(filePath));
		return data.text || "";
	}
	// basic text fallback
	if (
		mime.startsWith("text/") ||
		[".txt", ".md", ".csv", ".tsv", ".log"].includes(ext)
	) {
		return fs.readFileSync(filePath, "utf-8");
	}
	// unsupported formats -> just store empty and allow future extenders
	return "";
}


