import { useEffect, useState } from "react";
import api, { ChatRoom } from "../lib/api";
import RoomCard from "../components/RoomCard";
import { Link, useNavigate } from "react-router-dom";

export default function Home() {
	const [rooms, setRooms] = useState<ChatRoom[]>([]);
	const [creating, setCreating] = useState(false);
	const navigate = useNavigate();

	async function refresh() {
		const r = await api.listRooms();
		setRooms(r);
	}
	useEffect(() => {
		refresh();
	}, []);

	async function onCreate() {
		setCreating(true);
		try {
			const room = await api.createRoom();
			navigate(`/room/${room.id}`);
		} finally {
			setCreating(false);
		}
	}
	async function onDelete(id: string) {
		await api.deleteRoom(id);
		refresh();
	}

	return (
		<div>
			<div className="mb-6 flex items-center justify-between">
				<div>
					<div className="text-2xl font-semibold">Recent notebooks</div>
				</div>
				<button
					onClick={onCreate}
					disabled={creating}
					className="rounded-lg bg-brand/20 px-4 py-2 font-medium ring-1 ring-brand/50 hover:bg-brand/30 disabled:opacity-50"
				>
					{creating ? "Creating..." : "Create new"}
				</button>
			</div>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				<button
					onClick={onCreate}
					className="flex h-40 items-center justify-center rounded-xl bg-panel/40 text-soft ring-1 ring-white/5 hover:ring-white/10"
				>
					<div className="flex items-center gap-2">
						<div className="size-8 rounded-full bg-brand/30 ring-1 ring-brand/50 flex items-center justify-center text-brand">
							<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>
						</div>
						Create new notebook
					</div>
				</button>
            {rooms.map((r) => (
              <RoomCard key={r.id} room={r} onDelete={onDelete} onChanged={refresh} />
            ))}
			</div>
			<div className="mt-8 pb-3 text-soft text-sm">
				Need a guide? Open a room and use Suggested Actions to auto-generate Summary, FAQ, and Study Guide.
			</div>
		</div>
	);
}


