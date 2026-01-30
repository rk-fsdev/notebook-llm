import fs from "fs";
import path from "path";
import { ChatRoom, UploadedFileMeta } from "../types.js";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../");
const STORAGE_ROOT = path.join(ROOT, "storage");

function ensureDir(p: string) {
	if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

export function getStorageRoot() {
	ensureDir(STORAGE_ROOT);
	return STORAGE_ROOT;
}

export function roomsMetaPath() {
	return path.join(getStorageRoot(), "rooms.json");
}

function readJson<T>(p: string, fallback: T): T {
	try {
		if (!fs.existsSync(p)) return fallback;
		return JSON.parse(fs.readFileSync(p, "utf-8")) as T;
	} catch {
		return fallback;
	}
}

function writeJson<T>(p: string, data: T) {
	ensureDir(path.dirname(p));
	fs.writeFileSync(p, JSON.stringify(data, null, 2), "utf-8");
}

export function listRooms(): ChatRoom[] {
	const rooms = readJson<ChatRoom[]>(roomsMetaPath(), []);
	return rooms.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function createRoom(title?: string): ChatRoom {
	const now = Date.now();
	const room: ChatRoom = {
		id: uuidv4(),
		title: title?.trim() || "Untitled notebook",
		createdAt: now,
		updatedAt: now,
	};
	const rooms = listRooms();
	rooms.unshift(room);
	enforceRoomLimit(rooms);
	writeJson(roomsMetaPath(), rooms);
	ensureDir(roomDir(room.id));
	return room;
}

export function touchRoom(roomId: string) {
	const rooms = listRooms().map((r) =>
		r.id === roomId ? { ...r, updatedAt: Date.now() } : r
	);
	writeJson(roomsMetaPath(), rooms);
}

function enforceRoomLimit(rooms: ChatRoom[]) {
	const limit = 10;
	if (rooms.length <= limit) return;
	const toDelete = rooms.slice(limit);
	for (const r of toDelete) {
		deleteRoom(r.id);
	}
}

export function deleteRoom(roomId: string) {
	const rooms = listRooms().filter((r) => r.id !== roomId);
	writeJson(roomsMetaPath(), rooms);
	// remove directory
	const dir = roomDir(roomId);
	if (fs.existsSync(dir)) {
		fs.rmSync(dir, { recursive: true, force: true });
	}
}

export function roomDir(roomId: string) {
	return path.join(getStorageRoot(), roomId);
}

export function filesDir(roomId: string) {
	return path.join(roomDir(roomId), "files");
}

export function indexPath(roomId: string) {
	return path.join(roomDir(roomId), "index.json");
}

export function filesMetaPath(roomId: string) {
	return path.join(roomId ? roomDir(roomId) : "", "files.json");
}

export function listFiles(roomId: string): UploadedFileMeta[] {
	return readJson<UploadedFileMeta[]>(filesMetaPath(roomId), []);
}

export function saveFileMeta(
	roomId: string,
	meta: UploadedFileMeta
): UploadedFileMeta {
	const arr = listFiles(roomId);
	arr.push(meta);
	writeJson(filesMetaPath(roomId), arr);
	touchRoom(roomId);
	return meta;
}

export function removeFileMeta(roomId: string, fileId: string) {
	const arr = listFiles(roomId).filter((m) => m.id !== fileId);
	writeJson(filesMetaPath(roomId), arr);
	touchRoom(roomId);
}

export function getFilePath(roomId: string, fileId: string, filename: string) {
	return path.join(filesDir(roomId), `${fileId}__${filename}`);
}


// Overview (title + summary) per room
export function overviewPath(roomId: string) {
	return path.join(roomDir(roomId), "overview.json");
}

export function readOverview<T = any>(roomId: string): T | null {
	const p = overviewPath(roomId);
	if (!fs.existsSync(p)) return null;
	try {
		return JSON.parse(fs.readFileSync(p, "utf-8")) as T;
	} catch {
		return null;
	}
}

export function writeOverview(roomId: string, data: unknown) {
	const p = overviewPath(roomId);
	ensureDir(path.dirname(p));
	fs.writeFileSync(p, JSON.stringify(data, null, 2), "utf-8");
	touchRoom(roomId);
}

export function updateRoomTitle(roomId: string, title: string) {
	const rooms = listRooms().map((r) => (r.id === roomId ? { ...r, title } : r));
	fs.writeFileSync(roomsMetaPath(), JSON.stringify(rooms, null, 2), "utf-8");
}

// Chat history helpers
export function chatHistoryPath(roomId: string) {
	return path.join(roomDir(roomId), "history.json");
}

export function readChatHistory<T = any[]>(roomId: string): T {
	return readJson<T>(chatHistoryPath(roomId), [] as unknown as T);
}

export function appendChatHistory(roomId: string, entries: unknown[]) {
	const p = chatHistoryPath(roomId);
	const current = readJson<any[]>(p, []);
	current.push(...entries);
	writeJson(p, current);
	touchRoom(roomId);
}

export function clearChatHistory(roomId: string) {
	const p = chatHistoryPath(roomId);
	writeJson(p, [] as unknown as any[]);
	touchRoom(roomId);
}

