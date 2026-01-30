import { Router } from "express";
import { ensureOverview, loadOverview } from "../services/overview.js";
import { listFiles } from "../services/storage.js";

export const overviewRouter = Router({ mergeParams: true });

overviewRouter.get("/", async (req, res, next) => {
  try {
    const { roomId } = req.params as { roomId: string };
    const existing = loadOverview(roomId);
    if (existing) return res.json(existing);
    if (listFiles(roomId).length === 0) return res.status(404).json({ error: "No sources" });
    const ov = await ensureOverview(roomId);
    res.json(ov);
  } catch (e) {
    next(e);
  }
});


