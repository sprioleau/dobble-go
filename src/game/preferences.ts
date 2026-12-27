/** Choices remembered in this browser. Storage can be blocked, so every read has a fallback. */
import { type Difficulty, isDifficulty } from "./settings";

const PREFIX = "dobble-go:";

/** Kept in memory too, because the board checks some of these on every frame. */
const known = new Map<string, string | null>();

function read(key: string) {
	const saved = known.get(key);
	if (saved !== undefined) return saved;
	let value: string | null = null;
	try {
		value = localStorage.getItem(PREFIX + key);
	} catch {
		// Storage is blocked, so there's nothing saved
	}
	known.set(key, value);
	return value;
}

function write(key: string, value: string) {
	known.set(key, value);
	try {
		localStorage.setItem(PREFIX + key, value);
	} catch {
		// Private browsing: the choice lasts until the page closes
	}
	for (const listener of listeners) listener();
}

const listeners = new Set<() => void>();
export function subscribeToPreferences(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export const DEFAULT_DIFFICULTY: Difficulty = "easy";

export const preferences = {
	getDifficulty(): Difficulty {
		const value = read("difficulty");
		return isDifficulty(value) ? value : DEFAULT_DIFFICULTY;
	},
	setDifficulty: (value: Difficulty) => write("difficulty", value),
	isSoundOn: () => read("sound") !== "off",
	setSoundOn: (value: boolean) => write("sound", value ? "on" : "off"),
	isRotationOn: () => read("rotation") !== "off",
	setRotationOn: (value: boolean) => write("rotation", value ? "on" : "off"),
	getName: () => read("name") ?? "",
	setName: (value: string) => write("name", value),
	getBest: (difficulty: Difficulty) => Number(read(`best-${difficulty}`)) || 0,
	setBest: (difficulty: Difficulty, value: number) => write(`best-${difficulty}`, String(value)),
	/** Identifies this browser to its online battles. Only ever sent to our own server. */
	getPlayerToken() {
		const existing = read("player");
		if (existing) return existing;
		const token = crypto.randomUUID();
		write("player", token);
		return token;
	},
};
