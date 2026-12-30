export const ATTACK_KINDS = [
	"spin",
	"jitter",
	"wiggle",
	"blink",
	"decoy",
	"shuffle",
	"swap",
	"spotlight",
	"crowd",
] as const;
export type AttackKind = (typeof ATTACK_KINDS)[number];

/**
 * The attacks for two people sharing a screen. Both of them read both disks, so hiding symbols or adding decoys
 * would hurt the attacker just as much. These move the symbols instead, and only the player tapping them minds.
 */
export const SAME_SCREEN_ATTACKS = ["spin", "jitter", "wiggle", "swap"] as const satisfies AttackKind[];

type Attack = {
	name: string;
	description: string;
	/** What a higher level does. */
	stronger: string;
	/** How much this slows the computer rival down. */
	slow: number;
	/** Badge and ring colour, unlike any background it plays on, and line art (48 x 48). */
	tint: string;
	art: string;
};

/** Attacks that only make sense with a rival, or that a mode without one does its own way. */
export const RIVAL_ATTACKS: readonly AttackKind[] = ["decoy", "crowd"];

export const ATTACKS: Record<AttackKind, Attack> = {
	spin: {
		name: "Spin cycle",
		description: "The disks wind up faster and faster.",
		stronger: "Reaches a wilder top speed.",
		slow: 1.4,
		tint: "#e8114f",
		art: '<path d="M38 20a15 15 0 00-27-3M10 28a15 15 0 0027 3M11 8v9h9M37 40v-9h-9"/>',
	},
	jitter: {
		name: "Jitter",
		description: "Disks lurch, stall and change direction at random.",
		stronger: "Lurches harder, and the disks jump around.",
		slow: 1.5,
		tint: "#ffc400",
		art: '<path d="M5 26l7-12 7 20 8-24 7 22 4-8h5"/>',
	},
	wiggle: {
		name: "Wiggle",
		description: "Every symbol does its own bumpy dance.",
		stronger: "Bigger, faster moves.",
		slow: 1.3,
		tint: "#cbe619",
		art: '<path d="M6 17c6-9 12 9 18 0s12 9 18 0M6 32c6-9 12 9 18 0s12 9 18 0"/>',
	},
	blink: {
		name: "Blink",
		description: "Symbols fade in and out, each on its own beat.",
		stronger: "Symbols stay hidden for longer.",
		slow: 1.5,
		tint: "#5ce9ff",
		art: '<path d="M5 20c9 13 29 13 38 0M12 28l-4 6M24 31v7M36 28l4 6"/>',
	},
	decoy: {
		name: "Decoys",
		description: "Two extra disks that match nothing.",
		stronger: "One more decoy for each level.",
		slow: 1.6,
		tint: "#ff62df",
		art: '<path d="M5 16c6-3 12-3 19 1 7-4 13-4 19-1 0 11-5 17-11 17-4 0-6-5-8-5s-4 5-8 5c-6 0-11-6-11-17zM13 22h5M30 22h5"/>',
	},
	shuffle: {
		name: "Shuffle",
		description: "All the symbols are dealt again every few seconds.",
		stronger: "Deals again sooner.",
		slow: 1.4,
		tint: "#12b5a6",
		art: '<path d="M5 14h7c10 0 12 20 22 20h8M5 34h7c4 0 7-3 9-7M27 20c2-4 4-6 8-6h7M37 8l6 6-6 6M37 28l6 6-6 6"/>',
	},
	swap: {
		name: "Swap",
		description: "Symbols keep trading places on each disk.",
		stronger: "Trades faster.",
		slow: 1.4,
		tint: "#a970ff",
		art: '<path d="M8 17h30M30 8l9 9-9 9M40 32H10M18 23l-9 9 9 9"/>',
	},
	spotlight: {
		name: "Spotlight",
		description: "The lights go out. Search with a roaming spotlight.",
		stronger: "The light shrinks.",
		slow: 1.7,
		tint: "#ffffff",
		art: '<path d="M6 34l13-13 8 8-13 13zM19 21l1-9 16 16-9 1M34 5v6M43 14h-6M42 6l-5 5"/>',
	},
	crowd: {
		name: "Pile on",
		description: "Symbols hop off your rival's disks and onto yours.",
		stronger: "One more symbol for each level.",
		slow: 1.3,
		tint: "#35c759",
		art: '<circle cx="14" cy="34" r="8"/><circle cx="33" cy="34" r="8"/><path d="M24 4v15M17 13l7 7 7-7"/>',
	},
};

/** The one power-up that helps its owner instead of hurting a rival. */
export const CLEAR_OUT = {
	name: "Clear out",
	description: "Match twice while under attack, and a fifth of the wrong symbols leave your disks.",
	tint: "#f4f2eb",
	art: '<path d="M30 5L20 25M12 27l17 8M12 27c-1 6-3 10-7 13 6 3 13 4 19 3 3-2 5-5 5-8M38 22v8M34 26h8"/>',
};

/** The powers of story heroes who have one of their own. */
const HERO_POWERS = {
	clear: CLEAR_OUT,
	clue: {
		tint: "#7fe0a4",
		art: '<circle cx="20" cy="20" r="13"/><path d="M30 30l12 12M14 19q2-5 7-5"/>',
	},
	night: {
		tint: "#8fb4ff",
		art: '<path d="M22 6A18 18 0 1042 30 16 16 0 0122 6zM31 8h9l-9 10h9"/>',
	},
	decree: {
		tint: "#f9d744",
		art: '<path d="M7 37L5 14l11 9 8-14 8 14 11-9-2 23zM8 43h32"/>',
	},
};
export type HeroPower = keyof typeof HERO_POWERS;
const isHeroPower = (kind: string): kind is HeroPower => kind in HERO_POWERS;

const BURST_POINTS = Array.from({ length: 24 }, (_, index) => {
	const angle = (index / 24) * Math.PI * 2;
	const radius = index % 2 ? 41 : 48;
	return `${(50 + Math.sin(angle) * radius).toFixed(1)},${(50 - Math.cos(angle) * radius).toFixed(1)}`;
}).join(" ");

/** One chevron for each level, on a dark tab in the corner. */
function getLevelSvg(level: number) {
	const chevrons = Array.from({ length: level }, (_, index) => {
		const y = 91 - index * 9 - (3 - level) * 4.5;
		return `<path d="M72 ${y}l9 -8 9 8"/>`;
	});
	return `<rect x="62" y="58" width="38" height="40" rx="11" fill="#081732" stroke="#f4f2eb" stroke-width="3"/><g fill="none" stroke="#f9d744" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">${chevrons.join("")}</g>`;
}

/** The attack's badge as SVG markup. Built only from the constants above, never from user input. */
export function getBadgeSvg(kind: AttackKind | HeroPower, level = 1) {
	const { tint, art } = isHeroPower(kind) ? HERO_POWERS[kind] : ATTACKS[kind];
	return `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="${BURST_POINTS}" fill="${tint}" stroke="#081732" stroke-width="4.5"/><g transform="translate(23 23) scale(1.125)" fill="none" stroke="#081732" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round">${art}</g>${level > 1 ? getLevelSvg(level) : ""}</svg>`;
}

/** The plain badge that sits beside a disk, in the colour of its part of the ring. */
export const getRingBadgeSvg = (kind: AttackKind) =>
	`<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">${ATTACKS[kind].art}</svg>`;
