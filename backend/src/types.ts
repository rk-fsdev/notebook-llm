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

export type TextChunk = {
	docId: string;
	chunkId: string;
	text: string;
	index: number;
};

export type EmbeddingRecord = {
	id: string; // `${docId}:${chunkId}`
	vector: number[];
	metadata: {
		docId: string;
		chunkId: string;
		text: string;
	};
};

export type Citation = {
	docId: string;
	chunkId: string;
	text: string;
};

export type ChatResponse = {
	answer: string;
	citations: Citation[];
	suggestions?: string[];
};

export type ChatMessage = {
	id: string;
	role: "user" | "assistant";
	content: string;
	citations?: Citation[];
	timestamp: number;
};

export type SuggestedType = "summary" | "faq" | "study_guide";


