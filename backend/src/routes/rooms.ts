import { Router } from "express";
import { ChatRoom } from "../types.js";
import {
	createRoom,
	deleteRoom,
	listRooms,
	touchRoom,
	updateRoomTitle
} from "../services/storage.js";
import { z } from "zod";

export const roomsRouter = Router();

roomsRouter.get("/", (_req, res) => {
	const rooms = listRooms();
	res.json(rooms);
});

roomsRouter.post("/", (req, res) => {
	const Parsed = z
		.object({ title: z.string().optional() })
		.safeParse(req.body ?? {});
	const room = createRoom(Parsed.success ? Parsed.data.title : undefined);
	res.status(201).json(room);
});

roomsRouter.delete("/:roomId", (req, res) => {
	const { roomId } = req.params;
	deleteRoom(roomId);
	res.json({ ok: true });
});

roomsRouter.post("/:roomId/touch", (req, res) => {
	const { roomId } = req.params;
	touchRoom(roomId);
	res.json({ ok: true });
});

// Rename room title only (does not modify overview title)
roomsRouter.patch("/:roomId", (req, res) => {
	const { roomId } = req.params;
	const schema = z.object({ title: z.string().min(1).max(200) });
	const { title } = schema.parse(req.body ?? {});
	updateRoomTitle(roomId, title);
	touchRoom(roomId);
	res.json({ ok: true, id: roomId, title });
});


