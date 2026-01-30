import { Router } from "express";
import { z } from "zod";
import { generateSuggested } from "../services/rag.js";

export const actionsRouter = Router({ mergeParams: true });

actionsRouter.get("/", async (req, res, next) => {
	try {
		const { roomId } = req.params as { roomId: string };
		const schema = z.object({
			type: z.enum(["summary", "faq", "study_guide"])
		});
		const parsed = schema.parse(req.query);
		const text = await generateSuggested(roomId, parsed.type);
		res.json({ type: parsed.type, text });
	} catch (e) {
		next(e);
	}
});


