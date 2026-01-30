import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";
import {
	filesDir,
	getFilePath,
	listFiles,
	removeFileMeta,
	saveFileMeta
} from "../services/storage.js";
import { splitIntoChunks } from "../services/chunk.js";
import { addChunks, removeDoc, loadIndex } from "../services/vectorStore.js";
import { extractTextFromFile } from "../services/extractor.js";
import { ensureOverview } from "../services/overview.js";

export const filesRouter = Router({ mergeParams: true });

const upload = multer({
	storage: multer.diskStorage({
		destination: (req, _file, cb) => {
			const dir = filesDir(req.params.roomId);
			fs.mkdirSync(dir, { recursive: true });
			cb(null, dir);
		},
		filename: (_req, file, cb) => {
			cb(null, `${Date.now()}_${file.originalname}`);
		}
	})
});

filesRouter.get("/", (req, res) => {
	const { roomId } = req.params as { roomId: string }
	const files = listFiles(roomId);
	res.json(files);
});

filesRouter.post("/", upload.array("files"), async (req, res, next) => {
	try {
		const roomId = req.params.roomId;
		const files = (req.files as Express.Multer.File[]) || [];
		const hadFilesBefore = listFiles(roomId).length > 0;
		const metas = [];
		for (const f of files) {
			const id = uuidv4();
			const finalPath = getFilePath(roomId, id, f.originalname);
			fs.renameSync(f.path, finalPath);
			const meta = saveFileMeta(roomId, {
				id,
				filename: path.basename(finalPath),
				originalName: f.originalname,
				mimeType: f.mimetype,
				size: f.size,
				createdAt: Date.now()
			});
			metas.push(meta);
			// extract + index
			const text = await extractTextFromFile(finalPath, f.mimetype);
			if (text.trim().length) {
				const chunks = splitIntoChunks(text).map((t, idx) => ({
					docId: id,
					chunkId: String(idx),
					text: t,
					index: idx
				}));
				await addChunks(roomId, chunks);
			}
		}
		// If first upload, generate overview and rename room
		let overview: unknown = null;
		if (!hadFilesBefore) {
			try {
				overview = await ensureOverview(roomId);
			} catch {}
		}
		res.status(201).json({ uploaded: metas, overview });
	} catch (e) {
		next(e);
	}
});

filesRouter.delete("/:fileId", (req, res) => {
	const { roomId, fileId } = req.params as { roomId: string; fileId: string };
	// remove from vector store
	removeDoc(roomId, fileId);
	// remove physical file if present
	const meta = listFiles(roomId).find((m) => m.id === fileId);
	if (meta) {
		const filePath = path.join(filesDir(roomId), meta.filename);
		if (fs.existsSync(filePath)) fs.rmSync(filePath, { force: true });
	}
	removeFileMeta(roomId, fileId);
	res.json({ ok: true });
});

// preview extracted text by stitching stored chunks for the document
filesRouter.get("/:fileId/preview", (req, res) => {
	const { roomId, fileId } = req.params as { roomId: string; fileId: string };
	const index = loadIndex(roomId);
	const chunks = index.records
		.filter((r) => r.metadata.docId === fileId)
		.sort((a, b) => Number(a.metadata.chunkId) - Number(b.metadata.chunkId))
		.map((r) => r.metadata.text);
	const meta = listFiles(roomId).find((m) => m.id === fileId) || null;
	const stitched = chunks.join("\n\n");
	if (stitched.trim().length > 0 || !meta) {
		return res.json({ text: stitched, file: meta });
	}
	// Fallback: attempt direct extraction if no chunks were indexed (unsupported type at upload time)
	const filePath = path.join(filesDir(roomId), meta.filename);
	extractTextFromFile(filePath, meta.mimeType)
		.then((text) => res.json({ text, file: meta }))
		.catch(() => res.json({ text: "", file: meta }));
});


