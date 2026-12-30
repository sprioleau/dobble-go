/** Choices remembered in this browser. Storage can be blocked, so every read has a fallback. */
import { type Character, isAnimal, isCastName, isLook } from "./characters";
import { type Difficulty, type Format, isDifficulty, isFormat, isSharedFormat, type SharedFormat } from "./settings";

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

export const DEFAULT_CHARACTER: Character = { animal: "panda", look: "classic" };
/** Whoever sits across from the player on a shared screen. */
export const DEFAULT_GUEST: Character = { animal: "fox", look: "classic" };

const writeCharacter = (key: string, { animal, look, cast }: Character) =>
	write(key, [animal, look, ...(cast ? [cast] : [])].join("-"));

/** Reads a saved character. Gives back the same object until the choice changes, so React can compare it. */
function createCharacterReader(key: string, fallback: Character) {
	let known = { saved: "", value: fallback };
	return () => {
		const saved = read(key) ?? "";
		if (saved !== known.saved) {
			const [animal, look, cast] = saved.split("-");
			known = {
				saved,
				value: {
					animal: isAnimal(animal) ? animal : fallback.animal,
					look: isLook(look) ? look : fallback.look,
					...(isCastName(cast) ? { cast } : {}),
				},
			};
		}
		return known.value;
	};
}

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
	getCharacter: createCharacterReader("character", DEFAULT_CHARACTER),
	setCharacter: (character: Character) => writeCharacter("character", character),
	getGuest: createCharacterReader("guest", DEFAULT_GUEST),
	setGuest: (character: Character) => writeCharacter("guest", character),
	getFormat(): Format {
		const value = read("format");
		return isFormat(value) ? value : "duel";
	},
	setFormat: (value: Format) => write("format", value),
	/** Who is with whom when two people share the screen. */
	getSharedFormat(): SharedFormat {
		const value = read("shared-format");
		return isSharedFormat(value) ? value : "against";
	},
	setSharedFormat: (value: SharedFormat) => write("shared-format", value),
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
