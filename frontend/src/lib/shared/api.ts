import { token } from "./boot.ts";

export class ApiError extends Error {
	constructor(readonly status: number) {
		super(`The server answered ${status}`);
	}
}

async function read<T>(response: Response): Promise<T> {
	// Reset since the page loaded: the server now sends the "link expired"
	// page instead.
	if (response.status === 401) location.reload();
	if (!response.ok) throw new ApiError(response.status);
	return response.json();
}

export async function getJson<T>(
	path: string,
	params: Record<string, string> = {}
): Promise<T> {
	return read(
		await fetch(`${path}?${new URLSearchParams({ token, ...params })}`)
	);
}

export async function postJson(path: string, body: object): Promise<void> {
	await read(
		await fetch(path, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ token, ...body }),
		})
	);
}

// Games run on their own subdomains, which can't read this page's storage or
// cookies. Their links go through the proxy's /__dgb/enter, which sets the
// cookie the proxy reads when a game reports a result.
export function gameLink(url: string): string {
	const link = new URL(url);
	link.searchParams.set("token", token);
	return link.toString();
}
