import { Outlet, Link, useLocation } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import api from "./lib/api";
import ConfirmDialog from "./components/ConfirmDialog";

export default function App() {
	const location = useLocation();
	const [title, setTitle] = useState<string>("");
	const [renameOpen, setRenameOpen] = useState(false);

	const roomId = useMemo(() => {
		const m = location.pathname.match(/^\/room\/([^/]+)/);
		return m ? m[1] : null;
	}, [location.pathname]);

	async function loadTitle() {
		if (!roomId) {
			setTitle("");
			return;
		}
		try {
			const rooms = await api.listRooms();
			const r = rooms.find((x) => x.id === roomId);
			setTitle(r?.title ?? "");
		} catch {
			setTitle("");
		}
	}

	useEffect(() => {
		loadTitle();
		// listen for updates triggered by room page after uploads/renames
		const onTick = () => loadTitle();
		window.addEventListener("room-title-updated", onTick as EventListener);
		return () => window.removeEventListener("room-title-updated", onTick as EventListener);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [roomId]);

	return (
		<div className="min-h-screen bg-canvas text-white">
			<header className="sticky top-0 z-10 border-b border-white/5 bg-canvas">
				<div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
					<Link to="/" className="flex items-center gap-3">
						<div className="flex h-9 w-9 items-center justify-center rounded-md bg-white/10 ring-1 ring-white/10 hover:bg-white/15">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								viewBox="0 0 24 24"
								fill="currentColor"
								className="h-5 w-5 text-white"
								aria-hidden="true"
							>
								<path d="M12 3.172 3 10v10a1 1 0 0 0 1 1h6v-6h4v6h6a1 1 0 0 0 1-1V10l-9-6.828zM21 8.556V6a1 1 0 0 0-1-1h-2V3h2a3 3 0 0 1 3 3v3.556l-2-1.4z" />
							</svg>
							<span className="sr-only">Home</span>
						</div>
						<div className="text-lg font-semibold">NotebookLM-Mini</div>
					</Link>
					{title && (
						<div className="flex max-w-[60%] items-center gap-2">
							<div className="truncate rounded-lg bg-white/5 px-3 py-1.5 text-sm font-semibold text-white ring-1 ring-white/10 shadow-sm">
								<span className="mr-2 inline-block h-2 w-2 align-middle rounded-full bg-brand" />
								<span className="align-middle">{title}</span>
								{roomId && (
									<button
										className="rounded-md text-xs ml-3"
										title="Rename notebook"
										onClick={() => setRenameOpen(true)}
									>
										✎
									</button>
								)}
							</div>
						</div>
					)}
				</div>
			</header>
			<ConfirmDialog
				open={renameOpen}
				title="Rename notebook"
				description="This changes the room title only. Overview title remains the same."
				confirmText="Save"
				cancelText="Cancel"
				input
				defaultValue={title}
				placeholder="Notebook title"
				onCancel={() => setRenameOpen(false)}
				onConfirm={async (value) => {
					if (!roomId || !value || value === title) {
						setRenameOpen(false);
						return;
					}
					await api.renameRoom(roomId, value);
					await loadTitle();
					window.dispatchEvent(new Event("room-title-updated"));
					setRenameOpen(false);
				}}
			/>
			<main className="mx-auto max-w-7xl px-6 py-6 h-[calc(100vh-72px)]">
				<Outlet />
			</main>
		</div>
	);
}


