// How the launcher and the stats pages write names, times and places.

export function playerName(id: string, name?: string | null): string {
	return name || "Player …" + id.slice(-4);
}

export function serverName(server: {
	id: string;
	name: string | null;
}): string {
	return server.name || "Server …" + server.id.slice(-4);
}

/** 1 to 3 as a medal, any other rank as its number. */
export function medalOrRank(rank: number): string {
	return ["🥇", "🥈", "🥉"][rank - 1] ?? String(rank);
}

/** Seconds as "1:05" or "1:02:03", like the announcements' `duration`. */
export function formatTime(secs: number): string {
	const total = Math.round(secs);
	const pad = (n: number) => String(n).padStart(2, "0");
	const hours = Math.floor(total / 3600);
	const minutes = Math.floor(total / 60) % 60;
	return (
		(hours ? `${hours}:${pad(minutes)}` : minutes) + ":" + pad(total % 60)
	);
}
