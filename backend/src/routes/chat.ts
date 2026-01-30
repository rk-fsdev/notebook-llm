import { Router } from "express";
import { z } from "zod";
import { answerWithRag } from "../services/rag.js";
import { appendChatHistory } from "../services/storage.js";
import { v4 as uuidv4 } from "uuid";

export const chatRouter = Router({ mergeParams: true });

chatRouter.post("/", async (req, res, next) => {
	try {
		const { roomId } = req.params as { roomId: string };
		const schema = z.object({
			message: z.string().min(1),
			selectedDocIds: z.array(z.string()).optional()
		});
		const parsed = schema.parse(req.body);
		const result = await answerWithRag(roomId, parsed.message, parsed.selectedDocIds);
		// persist history
		const now = Date.now();
		appendChatHistory(roomId, [
			{ id: uuidv4(), role: "user", content: parsed.message, timestamp: now },
			{ id: uuidv4(), role: "assistant", content: result.answer, citations: result.citations, timestamp: now + 1 }
		]);
		res.json(result);
	} catch (e) {
		next(e);
	}
});


