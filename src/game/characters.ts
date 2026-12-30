/** The faces people battle as. Drawn in code, so moods and looks combine without a file for each. */
export const ANIMALS = ["panda", "fox", "chick", "rooster", "giraffe", "frog"] as const;
export type Animal = (typeof ANIMALS)[number];

export const LOOKS = ["classic", "battle", "cool"] as const;
export type Look = (typeof LOOKS)[number];

export type Mood = "calm" | "hurt" | "happy";
/** With a `cast` it is somebody from story mode, and `animal` is who players with an older version of the game see. */
export type Character = { animal: Animal; look: Look; cast?: string };

export const isAnimal = (value: unknown): value is Animal => ANIMALS.includes(value as Animal);
/** A name that could be somebody in the cast, now or in a newer version. */
export const isCastName = (value: unknown): value is string => typeof value === "string" && /^[a-z]{1,16}$/.test(value);
/** Whether two people look alike, apart from their clothes. */
export const isSamePerson = (a: Character, b: Character) => (a.cast ?? a.animal) === (b.cast ?? b.animal);
export const isLook = (value: unknown): value is Look => LOOKS.includes(value as Look);

const INK = "#081732";
const CREAM = "#f4f2eb";
const RED = "#f16932";
const YELLOW = "#f9d744";
const ORANGE = "#f8ae05";
const PINK = "#ffbcdd";

type Drawing = {
	name: string;
	/** Ears, combs and horns, drawn behind the head. The battle look has a chip in one of them. */
	back: string;
	chipped: string;
	/** The head's outline and its markings. */
	front: string;
	eyes: { left: number; right: number; y: number; r: number };
	/** Dark fur around the eyes needs light eyes. */
	hasLightEyes?: boolean;
	/** A beak or a snout. Without one, the mood draws the mouth. */
	nose: string;
	mouth: { x: number; y: number } | null;
	/** The eye patch's strap, kept inside the head. */
	strap: string;
};

const DRAWINGS: Record<Animal, Drawing> = {
	panda: {
		name: "Panda",
		back: `<circle cx="23" cy="25" r="14" fill="${INK}"/><circle cx="77" cy="25" r="14" fill="${INK}"/>`,
		chipped: `<circle cx="23" cy="25" r="14" fill="${INK}"/><path fill="${INK}" d="M64 30a14 14 0 018-18l3 9 5-9a14 14 0 0110 18z"/>`,
		front: `<path fill="${CREAM}" d="M50 17c24 0 39 15 39 37 0 23-16 36-39 36S11 77 11 54c0-22 15-37 39-37z"/><g fill="${INK}" stroke="none"><ellipse cx="31" cy="51" rx="13" ry="15" transform="rotate(28 31 51)"/><ellipse cx="69" cy="51" rx="13" ry="15" transform="rotate(-28 69 51)"/></g>`,
		eyes: { left: 33, right: 67, y: 50, r: 5.5 },
		hasLightEyes: true,
		nose: `<path fill="${INK}" d="M44 64h12l-6 6z"/>`,
		mouth: { x: 50, y: 75 },
		strap: "M17 34L55 45M78 44l9 -1",
	},
	fox: {
		name: "Fox",
		back: `<path fill="${RED}" d="M12 46L13 9l28 17zM88 46L87 9 59 26z"/><path fill="${INK}" stroke="none" d="M18 31l1-13 12 8zM82 31l-1-13-12 8z"/>`,
		chipped: `<path fill="${RED}" d="M12 46L13 9l28 17zM88 46l-1-20-7-1 3-13-24 14z"/><path fill="${INK}" stroke="none" d="M18 31l1-13 12 8zM77 30l-1-9-9 6z"/>`,
		front: `<path fill="${RED}" d="M50 21c21 0 36 9 40 27 1 7-7 14-17 22-8 7-15 20-23 20s-15-13-23-20C17 62 9 55 10 48c4-18 19-27 40-27z"/><path fill="${CREAM}" stroke="none" d="M13 51c13-3 26 1 31 13l6 7 6-7c5-12 18-16 31-13-2 6-9 11-16 17-8 7-14 19.500-21 19.500S37 75 29 68c-7-6-14-11-16-17z"/>`,
		eyes: { left: 33, right: 67, y: 50, r: 6 },
		nose: `<ellipse cx="50" cy="74" rx="7" ry="5.500" fill="${INK}"/>`,
		mouth: null,
		strap: "M18 34L55 45M78 45l8 -1",
	},
	chick: {
		name: "Chick",
		back: `<path fill="${YELLOW}" d="M45 24C36 16 38 7 44 6c1 4 3 6 5 8 1-5 5-9 10-8-1 7-1 12-5 18z"/>`,
		chipped: `<path fill="${YELLOW}" d="M43 24c-6-6-7-12-3-16l5 7 4-4 2 13zM55 24c0-7 2-11 8-12 1 5-1 9-4 12z"/>`,
		front: `<path fill="${YELLOW}" d="M50 20c24 0 39 15 39 36 0 22-16 34-39 34S11 78 11 56c0-21 15-36 39-36z"/><g fill="${ORANGE}" stroke="none" opacity=".75"><ellipse cx="23" cy="66" rx="7" ry="5"/><ellipse cx="77" cy="66" rx="7" ry="5"/></g>`,
		eyes: { left: 32, right: 68, y: 52, r: 6.5 },
		nose: `<path fill="${RED}" d="M37 63c4-6 22-6 26 0-4 4-8 5-13 5s-9-1-13-5z"/><path fill="${RED}" d="M41 67c2 7 6 10 9 10s7-3 9-10"/>`,
		mouth: null,
		strap: "M19 35L56 46M80 47l7 -1",
	},
	rooster: {
		name: "Rooster",
		back: `<path fill="#e2442f" d="M26 31c-9-9-5-20 5-19 1-9 14-12 19-4 5-8 18-5 19 4 10-1 14 10 5 19z"/>`,
		chipped: `<path fill="#e2442f" d="M26 31c-9-9-5-20 5-19 1-9 14-12 19-4l3 8 5-11c6 0 10 2 11 7 10-1 14 10 5 19z"/>`,
		front: `<path fill="#e2442f" d="M39 74c-5 8-3 17 3 18 5 1 8-4 8-9 0 5 3 10 8 9 6-1 8-10 3-18z"/><path fill="${CREAM}" d="M50 23c22 0 36 11 38 27 1 9-3 12-1 19-8 0-10 9-17 11-6 1-13 1-20 1s-14 0-20-1c-7-2-9-11-17-11 2-7-2-10-1-19 2-16 16-27 38-27z"/>`,
		eyes: { left: 31, right: 69, y: 50, r: 6 },
		nose: `<path fill="${ORANGE}" d="M36 60c5-9 23-9 28 0-3 7-8 15-14 15s-11-8-14-15z"/><path d="M37 61c8 4 18 4 26 0"/>`,
		mouth: null,
		strap: "M19 33L57 45M81 45l5 -1",
	},
	giraffe: {
		name: "Giraffe",
		back: `<path fill="none" stroke-width="6" d="M38 26l-4-13M62 26l4-13"/><circle cx="33" cy="11" r="6" fill="#9a5418"/><circle cx="67" cy="11" r="6" fill="#9a5418"/><path fill="${ORANGE}" d="M25 38C15 24 6 27 4 32c1 11 11 17 22 16zM75 38c10-14 19-11 21-6-1 11-11 17-22 16z"/>`,
		chipped: `<path fill="none" stroke-width="6" d="M38 26l-4-13M62 26l1-6"/><circle cx="33" cy="11" r="6" fill="#9a5418"/><path fill="${CREAM}" d="M59 20l3-5 4 3-1 5z"/><path fill="${ORANGE}" d="M25 38C15 24 6 27 4 32c1 11 11 17 22 16zM75 38c4-6 9-9 13-10l-2 8 9-2c-2 9-11 15-21 14z"/>`,
		front: `<path fill="${YELLOW}" d="M50 21c18 0 29 10 28 25-1 9-4 14-3 23H25c1-9-2-14-3-23-1-15 10-25 28-25z"/><g fill="#c9772b" stroke="none"><path d="M42 24l9-1 5 7-6 7-9-3z"/><path d="M24.500 40l7-7 5 5-3 5-9 2zM75.500 38l-7-5-4 6 4 5 7 1z"/></g><path fill="${CREAM}" d="M50 60c20 0 30 6 30 16 0 9-12 15-30 15s-30-6-30-15c0-10 10-16 30-16z"/>`,
		eyes: { left: 33, right: 67, y: 52, r: 5.5 },
		nose: `<g fill="${INK}" stroke="none"><ellipse cx="41" cy="71" rx="3" ry="4"/><ellipse cx="59" cy="71" rx="3" ry="4"/></g>`,
		mouth: { x: 50, y: 80 },
		strap: "M26 34L55 47M78 47l-1 0",
	},
	frog: {
		name: "Frog",
		back: `<circle cx="28" cy="31" r="17" fill="#57b35a"/><circle cx="72" cy="31" r="17" fill="#57b35a"/>`,
		chipped: `<circle cx="28" cy="31" r="17" fill="#57b35a"/><circle cx="72" cy="31" r="17" fill="#57b35a"/>`,
		front: `<path fill="#57b35a" d="M50 32c26 0 42 13 42 32 0 17-17 26-42 26S8 81 8 64c0-19 16-32 42-32z"/><path fill="#57b35a" stroke="none" d="M20 36h16v10H20zM64 36h16v10H64z"/><path fill="#b9e28c" stroke="none" d="M14 70c7 11 20 17.500 36 17.500S79 81 86 70c-9 5-22 8-36 8s-27-3-36-8z"/><circle cx="28" cy="31" r="10.500" fill="${CREAM}"/><circle cx="72" cy="31" r="10.500" fill="${CREAM}"/><g fill="${PINK}" stroke="none"><ellipse cx="19" cy="60" rx="6" ry="4"/><ellipse cx="81" cy="60" rx="6" ry="4"/></g>`,
		eyes: { left: 28, right: 72, y: 31, r: 5.5 },
		nose: `<path fill="none" stroke-width="3" d="M46 51v1M54 51v1"/>`,
		mouth: { x: 50, y: 62 },
		strap: "M47 34L60 32M83 31l2 0",
	},
};

export const ANIMAL_NAMES = Object.fromEntries(ANIMALS.map((animal) => [animal, DRAWINGS[animal].name])) as Record<
	Animal,
	string
>;
export const LOOK_NAMES: Record<Look, string> = { classic: "Classic", battle: "Battle", cool: "Cool" };

function drawEye(x: number, y: number, r: number, mood: Mood, isLight: boolean) {
	const color = isLight ? "#fff" : INK;
	if (mood === "hurt") {
		const d = r * 0.95;
		return `<path stroke="${color}" fill="none" d="M${x - d} ${y - d}l${2 * d} ${2 * d}M${x + d} ${y - d}l${-2 * d} ${2 * d}"/>`;
	}
	if (mood === "happy") {
		return `<path stroke="${color}" fill="none" d="M${x - r * 1.2} ${y + r * 0.5}q${r * 1.2} ${-r * 2} ${r * 2.4} 0"/>`;
	}
	const shine = isLight ? INK : "#fff";
	return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="none"/><circle cx="${x + r * 0.3}" cy="${y - r * 0.32}" r="${r * (isLight ? 0.5 : 0.36)}" fill="${shine}" stroke="none"/>`;
}

function drawMouth({ x, y }: { x: number; y: number }, mood: Mood) {
	if (mood === "hurt") return `<path fill="none" d="M${x - 9} ${y + 3}q4.500 -6 9 0t9 0"/>`;
	if (mood === "happy") return `<path fill="#c23a2c" d="M${x - 9} ${y - 2}h18c0 13-18 13-18 0z"/>`;
	return `<path fill="none" d="M${x - 8} ${y - 1}q8 8 16 0"/>`;
}

/** The whole face as SVG markup. Built only from the constants above, never from anything a player typed. */
export function getCharacterSvg({ animal, look }: Character, mood: Mood = "calm") {
	const { back, chipped, front, eyes, hasLightEyes = false, nose, mouth, strap } = DRAWINGS[animal];
	const { left, right, y, r } = eyes;
	const parts = [look === "battle" ? chipped : back, front, nose];
	if (mouth) parts.push(drawMouth(mouth, mood));

	if (look === "cool") {
		const lens = (x: number) =>
			`<path fill="${INK}" d="M${x - 14} ${y - 9}h28l-2 12c-2 8-22 8-24 0z"/><path stroke="#6ea2ff" stroke-width="3.500" fill="none" d="M${x - 6} ${y - 3}l-2 7M${x + 1} ${y - 3}l-2 7"/>`;
		parts.push(
			`<path fill="none" stroke-width="6" d="M${left + 10} ${y - 7}H${right - 10}"/>`,
			lens(left),
			lens(right),
		);
	} else {
		parts.push(drawEye(left, y, r, mood, hasLightEyes));
		if (look === "classic") parts.push(drawEye(right, y, r, mood, hasLightEyes));
	}
	if (look === "battle") {
		parts.push(
			`<path fill="none" stroke-width="4" d="${strap}"/>`,
			`<path fill="${INK}" stroke="${hasLightEyes ? "#4a5878" : INK}" stroke-width="3" d="M${right - 12} ${y - 9}q12 -5 24 0q1 20 -12 21q-13 -1 -12 -21z"/>`,
			`<path stroke="#6ea2ff" stroke-width="3" fill="none" d="M${right - 5} ${y - 4}q5 -2 9 0"/>`,
			`<path stroke="#c23a2c" stroke-width="3.500" fill="none" d="M${left - 9} ${y + 16}l12 6M${left - 6} ${y + 22}l3 -6M${left - 1} ${y + 24}l3 -6"/>`,
		);
	}
	return `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round">${parts.join("")}</g></svg>`;
}
