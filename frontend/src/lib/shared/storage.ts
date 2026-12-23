// Settings kept per browser. If storage is blocked there are none, and saving
// does nothing.

export function recall(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

export function remember(key: string, value: string): void {
	try {
		localStorage.setItem(key, value);
	} catch {
		// Forgotten on reload.
	}
}

export function recallJson<T>(key: string): T | null {
	try {
		return JSON.parse(recall(key) ?? 'null');
	} catch {
		return null;
	}
}

export function rememberJson(key: string, value: unknown): void {
	remember(key, JSON.stringify(value));
}
