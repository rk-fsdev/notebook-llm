import { Router } from "express";
import { clearChatHistory, readChatHistory } from "../services/storage.js";

export const historyRouter = Router({ mergeParams: true });

historyRouter.get("/", (req, res) => {
  const { roomId } = req.params as { roomId: string };
  const items = readChatHistory(roomId);
  res.json(items);
});

historyRouter.delete("/", (req, res) => {
  const { roomId } = req.params as { roomId: string };
  clearChatHistory(roomId);
  res.json({ ok: true });
});


