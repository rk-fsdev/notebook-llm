# NotebookLM Mini – Local, Source‑Grounded Notes and Chat

NotebookLM Mini lets you upload your own documents, get a concise overview, and chat with a local LLM that always grounds its answers in your sources (with citations). Nothing leaves your machine.

## What you get
- Source‑grounded chat with citations
- Automatic Overview (title + summary + emoji symbol) on first upload
- Three suggested questions under the input (and after each answer)
- Document previews (PDF and text) and per‑source selection

---

## Prerequisites
- Node.js 18+
- Ollama installed and running (`https://ollama.com`)
  - First time only:
    ```bash
    ollama pull phi3:mini
    ollama pull nomic-embed-text
    ```

Default ports:
- Backend: `http://localhost:3001`
- Frontend (Vite): `http://localhost:5173`

---

## Quick Start
Open two terminals at the project root.

1) Backend
```bash
cd backend
npm install
npm run dev
```
The API will be available at `http://localhost:3001`.

2) Frontend
```bash
cd frontend
npm install
npm run dev
```
Open the app at `http://localhost:5173`.

---

## How to Use
1) Create a notebook on the Home page.
2) Open the notebook (Room page).
3) Upload your sources (left “Sources” panel). Supported for preview: PDF and text formats (txt, md, csv/tsv, log). Other formats are still indexed if text is extracted; preview may be blank.
4) Wait for the Overview to generate
   - You’ll see a skeleton loader above the chat.
   - The input is temporarily disabled until the Overview is ready.
   - An emoji symbol is generated to visually tag the notebook.
5) Preview a document by clicking its name in the Sources list.
6) Select or deselect sources to control what the LLM can use for the next answer.
7) Ask a question in the chat
   - Answers include citations to specific chunks.
   - Use the “Scroll to latest” button (floating at the bottom) to jump to the newest messages.
8) Use Suggested Actions (Summary, FAQ, Study Guide) to generate helpful content from your sources. You can also play the result with the speaker button.
9) Rename notebooks
   - From Home: open the 3‑dot menu on a card → Edit title.
   - In a Room: click the pencil button next to the header title.
   - Note: Renaming a notebook does not change the Overview title (the Overview title is derived from content).

---

## Configuration (optional)
The backend reads the following env vars:
```
PORT=3001
OLLAMA_BASE=http://localhost:11434
OLLAMA_MODEL=phi3:mini
OLLAMA_EMBED_MODEL=nomic-embed-text
```
On Windows PowerShell you can set them for the current terminal session:
```powershell
$env:OLLAMA_BASE="http://localhost:11434"
```

---

## Troubleshooting
- “Ollama not reachable”
  - Make sure `ollama serve` is running (Ollama app open) and `OLLAMA_BASE` is correct.
- “Port in use”
  - Change the backend `PORT` (env var) or stop the conflicting process.
- No document preview
  - Preview shows extracted text for PDF or text files; other formats may not preview but are still indexed if text is available.
- TypeScript errors about third‑party types
  - The backend includes a local declaration for `pdf-parse`. Re‑run `npm install` if needed.

---

## Scripts
Backend:
- `npm run dev` – start the TS server with live reload
- `npm run build` – build to `dist/`
- `npm start` – run the built server

Frontend:
- `npm run dev` – start Vite dev server
- `npm run build` – build to `dist/`
- `npm run preview` – preview the production build

---

## Project Layout
```
backend/   Express API, storage, RAG pipeline
frontend/  React app (Vite + Tailwind)
```

Enjoy local, source‑grounded research with NotebookLM Mini!


## Directory Structure
```
.
├─ backend/
│  ├─ package.json
│  ├─ tsconfig.json
│  └─ src/
│     ├─ server.ts
│     ├─ types.ts
│     ├─ types/
│     │  └─ pdf-parse.d.ts               # Local type shim for pdf-parse
│     ├─ routes/
│     │  ├─ rooms.ts                     # Create/list/delete/rename rooms (10-room cap enforced by storage)
│     │  ├─ files.ts                     # Upload/list/delete files + preview endpoint
│     │  ├─ chat.ts                      # RAG chat endpoint with selected document IDs
│     │  ├─ actions.ts                   # Suggested Actions (summary/faq/study_guide)
│     │  ├─ overview.ts                  # Overview (title/summary/emoji), regenerate if needed
│     │  └─ history.ts                   # Persisted chat history per room
│     ├─ services/
│     │  ├─ storage.ts                   # Local JSON storage helpers
│     │  ├─ extractor.ts                 # PDF/text extraction
│     │  ├─ chunk.ts                     # Text chunking utilities
│     │  ├─ embeddings.ts                # Embeddings via Ollama (nomic-embed-text)
│     │  ├─ vectorStore.ts               # In-memory/on-disk vector index (cosine search)
│     │  ├─ llm.ts                       # LLM calls via Ollama (phi3:mini)
│     │  └─ rag.ts                       # RAG assembly (retrieve + prompt + parse)
│     └─ storage/                        # Generated at runtime (rooms, files, index.json, overview.json, history.json)
│
├─ frontend/
│  ├─ package.json
│  ├─ vite.config.ts
│  ├─ tailwind.config.js
│  ├─ tsconfig.json
│  └─ src/
│     ├─ main.tsx
│     ├─ App.tsx
│     ├─ index.css
│     ├─ lib/
│     │  └─ api.ts                       # HTTP client for backend APIs
│     ├─ components/
│     │  ├─ Chat.tsx                     # Chat UI with thinking indicator, suggestions, scroll-to-end
│     │  ├─ RoomCard.tsx                 # Home card UI with emoji, menu, date, source count
│     │  ├─ SuggestedActions.tsx         # Summary/FAQ/Study Guide + audio
│     │  ├─ UploadPanel.tsx              # Drag & drop / chooser, optimistic upload state
│     │  ├─ ConfirmDialog.tsx            # Reusable modal (confirm + input support)
│     │  └─ PreviewDialog.tsx            # Document preview (PDF/text)
│     └─ pages/
│        ├─ Home.tsx                     # Recent notebooks grid
│        └─ Room.tsx                     # Sources panel + chat panel
│
└─ instruction/                          # Reference images/specs (design guidance)
```

