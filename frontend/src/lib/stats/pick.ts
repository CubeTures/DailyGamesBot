// Who the pages compare: whole servers and single people.
import type { People, PickableServer } from "./replies.ts";

/**
 * The servers picked whole, and people from others. Servers by ID, not by
 * member, so whoever joins one later is included.
 */
export interface Pick {
	guilds: string[];
	people: string[];
}

export function othersIn(server: PickableServer, me: string): string[] {
	return server.members.filter((id) => id !== me);
}

/** The viewer and everyone in `servers`. */
export function everyoneIn(servers: PickableServer[], me: string): Set<string> {
	return new Set([me, ...servers.flatMap((s) => s.members)]);
}

export function hasAll(set: ReadonlySet<string>, ids: string[]): boolean {
	return ids.every((id) => set.has(id));
}

/** The viewer and everyone the pick stands for. */
export function pickedPeople(pick: Pick, { servers, me }: People): Set<string> {
	const guilds = servers.filter((s) => pick.guilds.includes(s.id));
	return new Set([...everyoneIn(guilds, me), ...pick.people]);
}

/**
 * What was saved, less what the viewer no longer shares; the primary server
 * if nothing was.
 */
export function restorePick(
	saved: Partial<Pick> | null,
	{ servers, primary, me }: People
): Pick {
	if (!Array.isArray(saved?.guilds) || !Array.isArray(saved.people)) {
		const home = servers.find((s) => s.id === primary) ?? servers[0];
		return { guilds: home ? [home.id] : [], people: [] };
	}
	const known = everyoneIn(servers, me);
	return {
		guilds: saved.guilds.filter((id) => servers.some((s) => s.id === id)),
		people: saved.people.filter((id) => id !== me && known.has(id)),
	};
}

/**
 * The people in `picked`. Of the servers with IDs in `whole`, those all of
 * whose members are in it are picked as servers.
 */
export function makePick(
	picked: ReadonlySet<string>,
	whole: string[],
	people: People
): Pick {
	const servers = people.servers.filter(
		(s) => whole.includes(s.id) && hasAll(picked, othersIn(s, people.me))
	);
	const covered = everyoneIn(servers, people.me);
	return {
		guilds: servers.map((s) => s.id),
		people: [...picked].filter((id) => !covered.has(id)),
	};
}
