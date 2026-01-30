import { Link } from "react-router-dom";
import { ChatRoom } from "../lib/api";
import { useEffect, useRef, useState } from "react";
import api from "../lib/api";
import ConfirmDialog from "./ConfirmDialog";

export default function RoomCard({
	room,
	onDelete,
	onChanged
}: { room: ChatRoom; onDelete: (id: string) => void; onChanged?: () => void; }) {
	const [open, setOpen] = useState(false);
	const rootRef = useRef<HTMLDivElement | null>(null);
	const [renameOpen, setRenameOpen] = useState(false);
	const [renameDefault, setRenameDefault] = useState(room.title);
	const [emoji, setEmoji] = useState<string>("📄");
	const [sourceCount, setSourceCount] = useState<number | null>(null);

	useEffect(() => {
		function onDocClick(e: MouseEvent) {
			if (!open) return;
			const el = rootRef.current;
			if (el && !el.contains(e.target as Node)) {
				setOpen(false);
			}
		}
		document.addEventListener("mousedown", onDocClick);
		return () => document.removeEventListener("mousedown", onDocClick);
	}, [open]);

	async function rename() {
		setOpen(false);
		setRenameDefault(room.title);
		setRenameOpen(true);
	}

	// fetch emoji and source count for card
	useEffect(() => {
		let canceled = false;
		(async () => {
			try {
				const files = await api.listFiles(room.id);
				if (!canceled) setSourceCount(files.length);
			} catch {}
			try {
				const ov = await api.overview(room.id);
				if (!canceled && ov?.emoji) setEmoji(ov.emoji);
			} catch {}
		})();
		return () => {
			canceled = true;
		};
	}, [room.id]);

	const formattedDate = new Date(room.updatedAt).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric"
	});

	return (
		<div
			ref={rootRef}
			className="group relative flex h-56 flex-col rounded-xl bg-panel/60 p-4 shadow-card ring-1 ring-white/5 hover:ring-white/10"
		>
			{/* Top row: big emoji + menu */}
			<div className="flex items-start justify-between">
				<div className="flex items-center gap-2">
					<div className="flex h-12 w-12 items-center justify-center text-4xl">
						<span className="leading-none">{emoji}</span>
					</div>
				</div>
				<div className="relative">
					<button
						onClick={() => setOpen((v) => !v)}
						className="px-3 py-1.5 rounded-full hover:ring-1 hover:ring-white/10 hover:bg-white/15 group-hover:block"
						aria-label="Menu"
					>
						⋮
					</button>
					{open && (
						<div className="absolute right-0 z-10 mt-2 w-40 rounded-md bg-panel p-1 ring-1 ring-white/10">
							<button
								onClick={rename}
								className="w-full rounded px-3 py-2 text-left text-sm hover:bg-white/10"
							>
								Edit title
							</button>
							<button
								onClick={() => onDelete(room.id)}
								className="w-full rounded px-3 py-2 text-left text-sm text-red-300 hover:bg-red-500/10"
							>
								Delete
							</button>
						</div>
					)}
				</div>
			</div>

			{/* Middle: title centered vertically */}
			<Link to={`/room/${room.id}`} className="block flex-1">
				<div className="flex h-full items-center">
					<div className="line-clamp-2 text-xl font-semibold leading-snug">
						{room.title}
					</div>
				</div>
			</Link>

			{/* Bottom: date + sources */}
			<div className="mt-2 text-soft text-xs">
				{formattedDate}
				{typeof sourceCount === "number" && (
					<>
						{" "}• {sourceCount} {sourceCount === 1 ? "source" : "sources"}
					</>
				)}
			</div>

			<ConfirmDialog
				open={renameOpen}
				title="Rename notebook"
				description="Update the room title. This does not change the overview summary title."
				confirmText="Save"
				cancelText="Cancel"
				input
				defaultValue={renameDefault}
				placeholder="Notebook title"
				onCancel={() => setRenameOpen(false)}
				onConfirm={async (value) => {
					if (!value || value === room.title) {
						setRenameOpen(false);
						return;
					}
					await api.renameRoom(room.id, value);
					onChanged?.();
					window.dispatchEvent(new Event("room-title-updated"));
					setRenameOpen(false);
				}}
			/>
		</div>
	);
}


