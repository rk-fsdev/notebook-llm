import "dotenv/config";
import express from "express";
import cors from "cors";
import "express-async-errors";
import path from "path";
import { roomsRouter } from "./routes/rooms.js";
import { filesRouter } from "./routes/files.js";
import { chatRouter } from "./routes/chat.js";
import { actionsRouter } from "./routes/actions.js";
import { getStorageRoot } from "./services/storage.js";
import { historyRouter } from "./routes/history.js";
import { overviewRouter } from "./routes/overview.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
	res.json({ ok: true });
});

app.use("/api/rooms", roomsRouter);
app.use("/api/rooms/:roomId/files", filesRouter);
app.use("/api/rooms/:roomId/chat", chatRouter);
app.use("/api/rooms/:roomId/actions", actionsRouter);
app.use("/api/rooms/:roomId/history", historyRouter);
app.use("/api/rooms/:roomId/overview", overviewRouter);

// serve uploaded files statically for previews
app.use("/storage", express.static(getStorageRoot()));

// error handler
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, _req: any, res: any, _next: any) => {
	console.error(err);
	res.status(500).json({ error: err?.message ?? "Internal Server Error" });
});

const PORT = Number(process.env.PORT || 3001);
app.listen(PORT, () => {
	console.log(`Backend listening on http://localhost:${PORT}`);
});


