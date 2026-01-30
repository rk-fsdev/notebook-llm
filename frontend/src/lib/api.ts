export type ChatRoom = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
};

export type UploadedFileMeta = {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: number;
};

export type ChatResponse = {
  answer: string;
  citations: { docId: string; chunkId: string; text: string }[];
  suggestions?: string[];
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: { docId: string; chunkId: string; text: string }[];
  timestamp: number;
};

export type RoomOverview = {
  title: string;
  summary: string;
  generatedAt: number;
  followups?: string[];
  emoji?: string;
};
const api = {
  async listRooms(): Promise<ChatRoom[]> {
    const r = await fetch("/api/rooms");
    return r.json();
  },
  async createRoom(title?: string): Promise<ChatRoom> {
    const r = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    return r.json();
  },
  async deleteRoom(roomId: string) {
    await fetch(`/api/rooms/${roomId}`, { method: "DELETE" });
  },
  async renameRoom(roomId: string, title: string) {
    await fetch(`/api/rooms/${roomId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
  },
  async listFiles(roomId: string): Promise<UploadedFileMeta[]> {
    const r = await fetch(`/api/rooms/${roomId}/files`);
    return r.json();
  },
  async uploadFiles(roomId: string, files: File[]) {
    const fd = new FormData();
    for (const f of files) fd.append("files", f);
    const r = await fetch(`/api/rooms/${roomId}/files`, {
      method: "POST",
      body: fd,
    });
    return r.json();
  },
  async deleteFile(roomId: string, fileId: string) {
    await fetch(`/api/rooms/${roomId}/files/${fileId}`, { method: "DELETE" });
  },
  async filePreview(roomId: string, fileId: string) {
    const r = await fetch(`/api/rooms/${roomId}/files/${fileId}/preview`);
    return r.json() as Promise<{ text: string; file: UploadedFileMeta | null }>;
  },
  async chat(
    roomId: string,
    message: string,
    selectedDocIds?: string[]
  ): Promise<ChatResponse> {
    const r = await fetch(`/api/rooms/${roomId}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, selectedDocIds }),
    });
    return r.json();
  },
  async suggested(roomId: string, type: "summary" | "faq" | "study_guide") {
    const r = await fetch(`/api/rooms/${roomId}/actions?type=${type}`);
    return r.json() as Promise<{ type: string; text: string }>;
  },
  async history(roomId: string) {
    const r = await fetch(`/api/rooms/${roomId}/history`);
    return r.json() as Promise<ChatMessage[]>;
  },
  async overview(roomId: string) {
    const r = await fetch(`/api/rooms/${roomId}/overview`);
    return r.json() as Promise<RoomOverview>;
  },
  async deleteHistory(roomId: string) {
    await fetch(`/api/rooms/${roomId}/history`, { method: "DELETE" });
  },
};

export default api;
