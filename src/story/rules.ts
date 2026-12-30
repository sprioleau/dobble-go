/** Story mode rules: plain data and no screen, so robots can play thousands of rounds. Times are in seconds. */
import type { AttackKind, HeroPower } from "@/game/attacks";
export type Power = AttackKind | HeroPower;
/** What the King can borrow. */
export const BORROWED: AttackKind[] = [
	"spin",
	"blink",
	"wiggle",
	"swap",
	"decoy",
	"spotlight",
	"crowd",
	"shuffle",
	"jitter",
];
/** One number each for easy, medium and hard, found with the robots in sim.ts. Their skill grows less evenly than one factor can say. */
export type BySpeed = [easy: number, medium: number, hard: number];
export type Goal =
	| { type: "race"; to: number }
	| { type: "clock"; to: number }
	| { type: "row"; to: number }
	| { type: "basket"; to: number; tip: number }
	| { type: "powers"; to: number; rivalTo: number }
	| { type: "fake"; to: number }
	| { type: "spark"; to: number }
	/** Only matches of this symbol count. Every `every` deals hold exactly one, and the rival gets the same deals. */
	| { type: "find"; symbol: number; to: number; every: number }
	/** The last heart is gone after this many wrong taps. */
	| { type: "hearts"; to: number; hearts: number }
	/** Pull the rope this far. When time is up, whoever is ahead wins. */
	| { type: "tug"; lead: number }
	/** A match before each wave. A missed wave brings new disks. `every` is in seconds. */
	| { type: "wave"; to: number; every: BySpeed; waves: number }
	/** Keep the fire going `for` seconds. A full fire `lasts` this long without a match. */
	| { type: "fire"; for: number; lasts: BySpeed }
	/** A symbol lands on each disk every so many seconds, and a match takes `off` away. More than `most` topples it. */
	| { type: "pile"; to: number; every: BySpeed; most: number; off: number }
	/** The next match is shown first, then hidden. */
	| { type: "card"; to: number }
	/** Two laps. In the second one the first comes back as a ghost, `grace` times as slow. */
	| { type: "ghost"; to: number; grace: BySpeed }
	| { type: "boss"; lead: number; phases: { kinds: AttackKind[]; level: number }[] };
export type Level = {
	/** Never changes, because saves remember it. */
	id: string;
	world: number;
	name: string;
	text: string;
	goal: Goal;
	symbols: number;
	seconds?: BySpeed;
	/** The rival's average seconds for each match. */
	pace?: BySpeed;
	/** On your disks for the whole level. */
	always?: { kind: AttackKind; level: number }[];
	/** Comes and goes in short bursts: the mildest way to meet a power. The King brings a different one each time. */
	gust?: AttackKind | "decree";
	slots?: number;
};
export type World = {
	/** Never changes, because saves remember it. */
	key: string;
	name: string;
	boss: string;
	bossName: string;
	/** The boss as somebody to play as. */
	hero: string;
	power: AttackKind | "decree";
	teaches: string;
};
export const WORLDS: World[] = [
	{
		key: "donut",
		name: "Donut dash",
		boss: "donut",
		bossName: "Dizzy",
		hero: "dizzy",
		power: "spin",
		teaches: "Dizzy spins a rival's disks.",
	},
	{
		key: "flame",
		name: "Flame camp",
		boss: "flame",
		bossName: "Flick",
		hero: "flick",
		power: "blink",
		teaches: "Flick makes a rival's symbols fade in and out.",
	},
	{
		key: "noodle",
		name: "Noodle bay",
		boss: "noodles",
		bossName: "Twirl",
		hero: "twirl",
		power: "wiggle",
		teaches: "Twirl makes a rival's symbols wiggle.",
	},
	{
		key: "cherry",
		name: "Cherry pair",
		boss: "cherries",
		bossName: "The twins",
		hero: "twins",
		power: "swap",
		teaches: "The twins make a rival's symbols trade places.",
	},
	{
		key: "studio",
		name: "Copycat studio",
		boss: "camera",
		bossName: "Snap",
		hero: "snap",
		power: "decoy",
		teaches: "Snap gives a rival fake disks.",
	},
	{
		key: "eye",
		name: "Eye tower",
		boss: "eyeball",
		bossName: "Iris",
		hero: "iris",
		power: "spotlight",
		teaches: "Iris turns out a rival's lights.",
	},
	{
		key: "burger",
		name: "Burger heights",
		boss: "burger",
		bossName: "Patty",
		hero: "patty",
		power: "crowd",
		teaches: "Patty piles more symbols on a rival's disks.",
	},
	{
		key: "trick",
		name: "Trick theatre",
		boss: "card",
		bossName: "Ace",
		hero: "ace",
		power: "shuffle",
		teaches: "Ace changes all of a rival's symbols.",
	},
	{
		key: "plant",
		name: "Power plant",
		boss: "bolt",
		bossName: "Zap",
		hero: "zap",
		power: "jitter",
		teaches: "Zap shakes a rival's disks.",
	},
	{
		key: "king",
		name: "Crown castle",
		boss: "king",
		bossName: "The King",
		hero: "king",
		power: "decree",
		teaches: "",
	},
];
const boss = (kind: AttackKind, level: number, lead: number): Goal => ({
	type: "boss",
	lead,
	phases: [{ kinds: [kind], level }],
});
export const LEVELS: Level[] = [
	{
		id: "donut-race",
		world: 0,
		name: "First to 3",
		text: "Find 3 matches before Dizzy does.",
		goal: { type: "race", to: 3 },
		symbols: 4,
		pace: [6.2, 3.45, 1.9],
		gust: "spin",
	},
	{
		id: "donut-clock",
		world: 0,
		name: "Beat the clock",
		text: "Find 7 matches before time runs out.",
		goal: { type: "clock", to: 7 },
		symbols: 4,
		seconds: [34, 19, 12],
	},
	{
		id: "donut-tug",
		world: 0,
		name: "Tug of war",
		text: "Each match pulls the rope. Pull it all the way to your side.",
		goal: { type: "tug", lead: 3 },
		symbols: 4,
		pace: [5.75, 2.9, 1.65],
	},
	{
		id: "donut-row",
		world: 0,
		name: "4 in a row",
		text: "Find 4 matches in a row. A wrong tap starts you over.",
		goal: { type: "row", to: 4 },
		symbols: 5,
		seconds: [35, 19, 11],
	},
	{
		id: "donut-spin",
		world: 0,
		name: "Round and round",
		text: "Find 6 matches while the disks spin.",
		goal: { type: "clock", to: 6 },
		symbols: 4,
		seconds: [41, 23, 14],
		always: [{ kind: "spin", level: 1 }],
	},
	{
		id: "donut-boss",
		world: 0,
		name: "Boss: Dizzy",
		text: "Push the star all the way to Dizzy. Watch out, the disks spin.",
		goal: boss("spin", 1, 4),
		symbols: 5,
		pace: [5.1, 2.85, 1.65],
	},
	{
		id: "flame-race",
		world: 1,
		name: "First to 5",
		text: "Find 5 matches before Flick does. Sometimes the symbols fade.",
		goal: { type: "race", to: 5 },
		symbols: 5,
		pace: [7.5, 3.95, 2.35],
		gust: "blink",
	},
	{
		id: "flame-row",
		world: 1,
		name: "5 in a row",
		text: "Find 5 matches in a row. A wrong tap starts you over.",
		goal: { type: "row", to: 5 },
		symbols: 5,
		seconds: [47, 24, 14],
	},
	{
		id: "flame-fire",
		world: 1,
		name: "Feed the fire",
		text: "Each match feeds the fire. Keep it burning for 40 seconds.",
		goal: { type: "fire", for: 40, lasts: [13.74, 8.42, 5.44] },
		symbols: 5,
	},
	{
		id: "flame-hearts",
		world: 1,
		name: "Mind the marshmallows",
		text: "Find 7 matches. Each wrong tap drops one of your 3 marshmallows.",
		goal: { type: "hearts", to: 7, hearts: 3 },
		symbols: 5,
		seconds: [42, 24, 14],
	},
	{
		id: "flame-blink",
		world: 1,
		name: "Blink and find",
		text: "Find 6 matches while the symbols fade in and out.",
		goal: { type: "clock", to: 6 },
		symbols: 5,
		seconds: [54, 31, 18],
		always: [{ kind: "blink", level: 1 }],
	},
	{
		id: "flame-boss",
		world: 1,
		name: "Boss: Flick",
		text: "Push the star to Flick. The symbols fade in and out.",
		goal: boss("blink", 1, 4),
		symbols: 5,
		pace: [5.25, 2.85, 1.65],
	},
	{
		id: "noodle-clock",
		world: 2,
		name: "Wobbly noodles",
		text: "Find 8 matches before time runs out. Sometimes the symbols wiggle.",
		goal: { type: "clock", to: 8 },
		symbols: 5,
		seconds: [48, 26, 15],
		gust: "wiggle",
	},
	{
		id: "noodle-wave",
		world: 2,
		name: "Beat the wave",
		text: "Find a match before each wave. Miss 3 waves and you are washed away.",
		goal: { type: "wave", to: 9, every: [6.7, 3.8, 2.36], waves: 3 },
		symbols: 5,
	},
	{
		id: "noodle-bowl",
		world: 2,
		name: "Fill the bowl",
		text: "Each match adds a noodle. A wrong tap drops one. Get 8.",
		goal: { type: "basket", to: 8, tip: 1 },
		symbols: 5,
		seconds: [47, 25, 15],
	},
	{
		id: "noodle-tug",
		world: 2,
		name: "Noodle tug",
		text: "Each match pulls the noodle. Pull it all the way to your side.",
		goal: { type: "tug", lead: 3 },
		symbols: 5,
		pace: [9.6, 4.5, 2.4],
		always: [{ kind: "wiggle", level: 1 }],
	},
	{
		id: "noodle-race",
		world: 2,
		name: "Race on the waves",
		text: "Find 6 matches before Twirl does. The symbols wiggle.",
		goal: { type: "race", to: 6 },
		symbols: 5,
		pace: [8.15, 4.35, 2.4],
		always: [{ kind: "wiggle", level: 2 }],
	},
	{
		id: "noodle-boss",
		world: 2,
		name: "Boss: Twirl",
		text: "Push the star to Twirl. The symbols wiggle about.",
		goal: boss("wiggle", 2, 4),
		symbols: 5,
		pace: [4.65, 2.35, 1.35],
	},
	{
		id: "cherry-basket",
		world: 3,
		name: "Fill the basket",
		text: "Pick 7 cherries. A wrong tap tips 2 out.",
		goal: { type: "basket", to: 7, tip: 2 },
		symbols: 5,
		seconds: [57, 28, 16],
		gust: "swap",
	},
	{
		id: "cherry-fake",
		world: 3,
		name: "Find the fake",
		text: "Three disks share a symbol. Tap the disk that does not.",
		goal: { type: "fake", to: 5 },
		symbols: 4,
		seconds: [40, 21, 13],
	},
	{
		id: "cherry-race",
		world: 3,
		name: "First to 6",
		text: "Find 6 matches before the twins do. The symbols trade places.",
		goal: { type: "race", to: 6 },
		symbols: 5,
		pace: [8.05, 4.3, 2.4],
		always: [{ kind: "swap", level: 1 }],
	},
	{
		id: "cherry-twin",
		world: 3,
		name: "Race your twin",
		text: "Find 5 matches. Then find 5 more, faster than you just did.",
		goal: { type: "ghost", to: 5, grace: [1.08, 1.07, 1.1] },
		symbols: 5,
	},
	{
		id: "cherry-row",
		world: 3,
		name: "Steady picking",
		text: "Find 5 matches in a row while the symbols trade places.",
		goal: { type: "row", to: 5 },
		symbols: 5,
		seconds: [55, 27, 15],
		always: [{ kind: "swap", level: 1 }],
	},
	{
		id: "cherry-boss",
		world: 3,
		name: "Boss: The twins",
		text: "Push the star to the twins. Symbols keep trading places.",
		goal: boss("swap", 2, 4),
		symbols: 6,
		pace: [5.65, 3.05, 1.7],
	},
	{
		id: "studio-clock",
		world: 4,
		name: "Smile for the camera",
		text: "Find 7 matches. Sometimes fake disks join in. They match nothing.",
		goal: { type: "clock", to: 7 },
		symbols: 5,
		seconds: [48, 26, 14],
		gust: "decoy",
	},
	{
		id: "studio-fake",
		world: 4,
		name: "Spot the fake photo",
		text: "Three photos share a symbol. Tap the photo that does not.",
		goal: { type: "fake", to: 5 },
		symbols: 5,
		seconds: [52, 28, 16],
	},
	{
		id: "studio-wave",
		world: 4,
		name: "Beat the flash",
		text: "Find a match before each flash. Miss 3 flashes and the film is full.",
		goal: { type: "wave", to: 10, every: [6.7, 3.8, 2.36], waves: 3 },
		symbols: 5,
	},
	{
		id: "studio-hearts",
		world: 4,
		name: "Careful shots",
		text: "Only two photos match. Find 7 before your third wrong tap.",
		goal: { type: "hearts", to: 7, hearts: 3 },
		symbols: 5,
		seconds: [60, 34, 20],
		always: [{ kind: "decoy", level: 1 }],
	},
	{
		id: "studio-race",
		world: 4,
		name: "Only the real photos",
		text: "Find 5 matches before Snap does. Fake photos match nothing.",
		goal: { type: "race", to: 5 },
		symbols: 5,
		pace: [9.2, 4.9, 2.9],
		always: [{ kind: "decoy", level: 1 }],
	},
	{
		id: "studio-boss",
		world: 4,
		name: "Boss: Snap",
		text: "Push the star to Snap. Fake disks match nothing.",
		goal: boss("decoy", 1, 4),
		symbols: 5,
		pace: [4.95, 2.5, 1.45],
	},
	{
		id: "eye-race",
		world: 5,
		name: "First to 5 in the dark",
		text: "Find 5 matches before Iris does. Sometimes the lights go out.",
		goal: { type: "race", to: 5 },
		symbols: 5,
		pace: [7.5, 3.7, 2.25],
		gust: "spotlight",
	},
	{
		id: "eye-find",
		world: 5,
		name: "Find the eyes",
		text: "Find 3 eye matches before Iris does. One comes in every 3 deals.",
		goal: { type: "find", symbol: 7, to: 3, every: 3 },
		symbols: 6,
		pace: [6, 3.3, 1.85],
	},
	{
		id: "eye-powers",
		world: 5,
		name: "Use 3 powers",
		text: "Two matches charge a teammate. Use 3 powers before Iris finds 9.",
		goal: { type: "powers", to: 3, rivalTo: 9 },
		symbols: 5,
		pace: [3.15, 2.1, 1.55],
	},
	{
		id: "eye-lamp",
		world: 5,
		name: "Keep the lamp lit",
		text: "Each match feeds the lamp. Keep it lit for 45 seconds.",
		goal: { type: "fire", for: 45, lasts: [14.88, 8.69, 5.44] },
		symbols: 6,
	},
	{
		id: "eye-dark",
		world: 5,
		name: "Follow the light",
		text: "Find 6 matches. You can only see where the light is.",
		goal: { type: "clock", to: 6 },
		symbols: 5,
		seconds: [58, 32, 18],
		always: [{ kind: "spotlight", level: 1 }],
	},
	{
		id: "eye-boss",
		world: 5,
		name: "Boss: Iris",
		text: "Push the star to Iris. The lights go out.",
		goal: boss("spotlight", 1, 5),
		symbols: 5,
		pace: [5.1, 2.6, 1.45],
	},
	{
		id: "burger-race",
		world: 6,
		name: "First to 7",
		text: "Find 7 matches before Patty does. Sometimes more symbols pile on.",
		goal: { type: "race", to: 7 },
		symbols: 5,
		pace: [6.75, 3.4, 1.8],
		gust: "crowd",
	},
	{
		id: "burger-find",
		world: 6,
		name: "Burger hunt",
		text: "Find 3 burger matches before Patty does. One comes in every 3 deals.",
		goal: { type: "find", symbol: 37, to: 3, every: 3 },
		symbols: 4,
		pace: [6, 3.3, 1.8],
		always: [{ kind: "crowd", level: 1 }],
	},
	{
		id: "burger-pile",
		world: 6,
		name: "Don't let it topple",
		text: "The stack grows while you wait. Each match takes 2 symbols off.",
		goal: { type: "pile", to: 10, every: [2.7, 1.5, 0.81], most: 5, off: 2 },
		symbols: 4,
	},
	{
		id: "burger-basket",
		world: 6,
		name: "Build a burger",
		text: "Each match adds a layer. A wrong tap drops 2. Stack up 8.",
		goal: { type: "basket", to: 8, tip: 2 },
		symbols: 5,
		seconds: [51, 26, 15],
	},
	{
		id: "burger-clock",
		world: 6,
		name: "Extra toppings",
		text: "Find 8 matches with more symbols on every disk.",
		goal: { type: "clock", to: 8 },
		symbols: 5,
		seconds: [58, 32, 19],
		always: [{ kind: "crowd", level: 1 }],
	},
	{
		id: "burger-boss",
		world: 6,
		name: "Boss: Patty",
		text: "Push the star to Patty. More symbols pile onto your disks.",
		goal: boss("crowd", 1, 5),
		symbols: 5,
		pace: [4.55, 2.25, 1.25],
	},
	{
		id: "trick-clock",
		world: 7,
		name: "Watch the shuffle",
		text: "Find 8 matches. Sometimes all the symbols change.",
		goal: { type: "clock", to: 8 },
		symbols: 5,
		seconds: [52, 26, 14],
		gust: "shuffle",
	},
	{
		id: "trick-card",
		world: 7,
		name: "Remember the card",
		text: "Ace shows you the next match. Remember it, then find it.",
		goal: { type: "card", to: 8 },
		symbols: 5,
		seconds: [47, 26, 15],
		always: [{ kind: "decoy", level: 1 }],
	},
	{
		id: "trick-spark",
		world: 7,
		name: "Hold the wand",
		text: "Whoever matched last holds the wand. Hold it for 15 seconds in all.",
		goal: { type: "spark", to: 15 },
		symbols: 6,
		pace: [8.1, 4.2, 1.95],
	},
	{
		id: "trick-ghost",
		world: 7,
		name: "Race your ghost",
		text: "Find 5 matches. Then beat the ghost of your first try.",
		goal: { type: "ghost", to: 5, grace: [1.06, 1.05, 1.07] },
		symbols: 5,
	},
	{
		id: "trick-race",
		world: 7,
		name: "Quick hands",
		text: "Find 6 matches before Ace does. The symbols keep changing.",
		goal: { type: "race", to: 6 },
		symbols: 5,
		pace: [9.05, 4.2, 1.95],
		always: [{ kind: "shuffle", level: 1 }],
	},
	{
		id: "trick-boss",
		world: 7,
		name: "Boss: Ace",
		text: "Push the star to Ace. All the symbols keep changing.",
		goal: boss("shuffle", 1, 5),
		symbols: 6,
		pace: [5.4, 3, 1.45],
	},
	{
		id: "plant-spark",
		world: 8,
		name: "Hold the spark",
		text: "Whoever matched last holds the spark. Hold it for 15 seconds in all.",
		goal: { type: "spark", to: 15 },
		symbols: 5,
		pace: [8.5, 4.25, 2.05],
		gust: "jitter",
	},
	{
		id: "plant-clock",
		world: 8,
		name: "Shaky ground",
		text: "Find 8 matches while everything shakes.",
		goal: { type: "clock", to: 8 },
		symbols: 5,
		seconds: [63, 34, 20],
		always: [{ kind: "jitter", level: 1 }],
	},
	{
		id: "plant-fuse",
		world: 8,
		name: "Don't blow the fuse",
		text: "Find 10 matches. The third wrong tap blows the fuse.",
		goal: { type: "hearts", to: 10, hearts: 3 },
		symbols: 6,
		seconds: [59, 32, 18],
	},
	{
		id: "plant-powers",
		world: 8,
		name: "Full power",
		text: "Two matches charge a teammate. Use 4 powers before Zap finds 11.",
		goal: { type: "powers", to: 4, rivalTo: 11 },
		symbols: 6,
		pace: [3.1, 2.05, 1.45],
	},
	{
		id: "plant-wave",
		world: 8,
		name: "Dodge the sparks",
		text: "Find a match before each spark. Three sparks and the lights go out.",
		goal: { type: "wave", to: 6, every: [9.8, 5.5, 3.41], waves: 3 },
		symbols: 5,
		always: [{ kind: "jitter", level: 1 }],
	},
	{
		id: "plant-boss",
		world: 8,
		name: "Boss: Zap",
		text: "Push the star to Zap. The disks shake harder.",
		goal: boss("jitter", 2, 5),
		symbols: 6,
		pace: [5.75, 3.05, 1.7],
	},
	{
		id: "king-race",
		world: 9,
		name: "The castle gate",
		text: "Find 7 matches before the King does. He keeps borrowing powers.",
		goal: { type: "race", to: 7 },
		symbols: 6,
		pace: [8.3, 4.35, 2.35],
		gust: "decree",
	},
	{
		id: "king-find",
		world: 9,
		name: "Find the crowns",
		text: "Find 3 crown matches before the King does. One comes in every 3 deals.",
		goal: { type: "find", symbol: 42, to: 3, every: 3 },
		symbols: 5,
		pace: [7.05, 3.9, 2.2],
		always: [{ kind: "swap", level: 1 }],
	},
	{
		id: "king-pile",
		world: 9,
		name: "The royal feast",
		text: "The feast piles up while you wait. Each match takes 2 symbols off.",
		goal: { type: "pile", to: 9, every: [3.1, 1.7, 1], most: 5, off: 2 },
		symbols: 5,
	},
	{
		id: "king-card",
		world: 9,
		name: "The royal secret",
		text: "The King shows you the next match. Remember it, then find it.",
		goal: { type: "card", to: 7 },
		symbols: 6,
		seconds: [51, 29, 16],
		always: [{ kind: "decoy", level: 1 }],
	},
	{
		id: "king-tug",
		world: 9,
		name: "Tug for the crown",
		text: "Each match pulls the crown. Pull it all the way to your side.",
		goal: { type: "tug", lead: 4 },
		symbols: 6,
		pace: [14.05, 6.55, 3.35],
		always: [{ kind: "spin", level: 2 }],
	},
	{
		id: "king-boss",
		world: 9,
		name: "The King of Crowns",
		text: "He uses the powers you leave behind, so pick your three with care.",
		goal: { type: "boss", lead: 6, phases: [] },
		symbols: 6,
		pace: [5.45, 2.85, 1.55],
		slots: 3,
	},
];
export const isBoss = (level: Level) => level.goal.type === "boss";
export type Speed = "easy" | "medium" | "hard";
const SPEEDS: Speed[] = ["easy", "medium", "hard"];
/** How long a child at each speed takes, next to one at medium. */
const TEMPO: Record<Speed, number> = { easy: 1.8, medium: 1, hard: 0.65 };
/** How often Shuffle deals again on the board, so that a slow reader can still finish a search. */
export const SHUFFLE_CALM: Record<Speed, number> = { easy: 1.4, medium: 1, hard: 1 };
/** The strongest first. One from each row never makes the disks unreadable, whichever two are left. */
const HIDERS: AttackKind[] = ["spotlight", "decoy", "blink", "crowd"];
const MOVERS: AttackKind[] = ["jitter", "shuffle", "swap", "spin", "wiggle"];
/** What the King does depends on who stayed at home: the strongest of each sort. */
export function getKingPhases(squad: Power[]): { kinds: AttackKind[]; level: number }[] {
	const pick = (kinds: AttackKind[]) => kinds.find((kind) => !squad.includes(kind)) ?? "wiggle";
	const [hider, mover] = [pick(HIDERS), pick(MOVERS)];
	return [
		{ kinds: [mover], level: 1 },
		{ kinds: [hider], level: 2 },
		{ kinds: [hider, mover], level: 1 },
	];
}
/** How much longer the rival needs while each power is on them. */
const SLOW: Partial<Record<Power, number>> = {
	spin: 1.9,
	blink: 2.1,
	wiggle: 1.9,
	swap: 1.9,
	decoy: 2.2,
	spotlight: 2.3,
	crowd: 2,
	shuffle: 2,
	jitter: 2.1,
};
const POWER_SECONDS = 7,
	FREEZE_SECONDS = 4,
	/** Long enough for two finds, which is worth as much as seven seconds with fewer symbols. */
	CLUE_SECONDS = 4,
	NIGHT_SECONDS = 3,
	DECREE_SECONDS = 9,
	CHARGE = 3,
	ATTACK_SECONDS = 7,
	BOSS_SECONDS = 75,
	TUG_SECONDS = 60,
	/** A first look at a power: when it comes, how long it stays, and the rest in between. */
	GUST_FIRST = 4,
	GUST_SECONDS = 5,
	GUST_GAP = 6,
	/** How much of a full fire: at the start, for a match, and for a wrong tap. */
	FIRE = { start: 1, log: 0.35, water: 0.1 },
	/** The slowest a ghost can be for each match, so that dawdling in the first lap wins nothing. */
	GHOST_PAR = 5,
	/** A ghost only waits a moment for a teammate, or the second lap would be no race. */
	GHOST_WAIT = 0.7;
/** How long the next match is shown for. A wrong tap shows it again. */
export const CARD_SECONDS = 1.5;
/** The boss winds up for this long before an attack. A match (or a teammate's power) in that time blocks it. */
export const WARN_SECONDS = 1.2;
/** Seconds from one attack to the next warning-and-attack, and the same after a block. */
/** A new phase opens with a short tantrum, then an attack. */
const PHASE_GAP = 2.8;
const ATTACK_GAP = 5,
	BLOCK_GAP = 3.5;
export type Event =
	| { type: "rival" }
	| { type: "attack"; kinds: AttackKind[] }
	| { type: "attackEnds" }
	| { type: "warn"; kinds: AttackKind[] }
	| { type: "blocked"; kinds: AttackKind[] }
	| { type: "phase"; phase: number }
	/** A power comes or goes in a level without a boss battle. */
	| { type: "gust"; kinds: AttackKind[] }
	| { type: "gustEnds" }
	/** Too late: the board needs new disks. */
	| { type: "wave" }
	/** The ghost sets off. */
	| { type: "lap" }
	| { type: "end" };
export type Round = ReturnType<typeof createRound>;
/** `help` is how many times in a row the player lost this level: each one slows the rival and the clock a little. */
export function createRound(
	level: Level,
	squad: Power[],
	{ speed = "medium" as Speed, help = 0, random = Math.random } = {},
) {
	const { goal } = level;
	const ease = 1 + Math.min(4, help) * 0.12;
	const speedIndex = SPEEDS.indexOf(speed) as 0 | 1 | 2;
	const pace = (level.pace?.[speedIndex] ?? 0) * ease;
	const hasClock = level.seconds !== undefined;
	const limit = hasClock
		? Math.round((level.seconds?.[speedIndex] ?? 0) * ease)
		: goal.type === "boss"
			? BOSS_SECONDS
			: goal.type === "tug"
				? TUG_SECONDS
				: goal.type === "fire"
					? goal.for
					: 0;

	const phases = goal.type === "boss" ? (goal.phases.length ? goal.phases : getKingPhases(squad)) : [];
	const perCharge = goal.type === "powers" ? 2 : CHARGE;
	const state = {
		mine: 0,
		theirs: 0,
		wrong: 0,
		row: 0,
		used: 0,
		best: 0,
		time: limit,
		elapsed: 0,
		holder: null as null | "me" | "rival",
		/** Where the boss's star is: +lead is a win, -lead is a loss. */
		push: 0,
		phase: 0,
		freeze: 0,
		clear: 0,
		clue: 0,
		/** Matches of any symbol, so also the number of this table. */
		found: 0,
		/** How full the fire is, and the lowest it has been. */
		fire: goal.type === "fire" ? FIRE.start : 0,
		low: 1,
		/** Seconds until the next wave, and the waves that came too soon. */
		wave: goal.type === "wave" ? goal.every[speedIndex] * ease : 0,
		missed: 0,
		/** Symbols on top of the usual number, and the most there have been. */
		stack: 0,
		tallest: 0,
		/** Seconds the next match is still shown. Nothing else moves, and taps don't count. */
		card: goal.type === "card" ? CARD_SECONDS : 0,
		lap: 1,
		/** When the ghost makes each match, in seconds from the start of the lap. */
		ghost: [] as number[],
		lapTime: 0,
		/** Everybody but the player is asleep. */
		night: 0,
		powers: squad.map((kind) => ({ kind, charge: 0, left: 0, as: kind })),
		attack: [] as { kind: AttackKind; level: number }[],
		attackLeft: 0,
		nextAttack: 6,
		isWarned: false,
		blocked: 0,
		won: null as null | boolean,
	};
	const nextPace = () => pace * (0.65 + random() * 0.7);
	/** Work left before the rival's next match. The first match gets a small head start. */
	let work = pace ? nextPace() + 1 : Number.POSITIVE_INFINITY;
	let rivalFound = 0,
		nextStack = goal.type === "pile" ? goal.every[speedIndex] * ease : 0,
		nextGust = GUST_FIRST;
	/** Which deals hold the symbol to find: one at a random place in every few. Both players get this same row of deals. */
	const plan =
		goal.type === "find"
			? Array.from({ length: goal.to }, (_, group) => (group + random()) * goal.every).map(Math.floor)
			: [];
	const end = (won: boolean): Event[] => {
		if (state.won === null) state.won = won;
		return [{ type: "end" }];
	};
	const getSlow = () =>
		state.powers.reduce((slow, { as, left }) => (left > 0 ? Math.max(slow, SLOW[as] ?? 1) : slow), 1);
	function check(): Event[] {
		if (state.won !== null) return [];
		const { mine, theirs, push } = state;
		if (goal.type === "race" || goal.type === "find" || (goal.type === "ghost" && state.lap === 2)) {
			if (mine >= goal.to) return end(true);
			if (theirs >= goal.to) return end(false);
		}
		if (
			(goal.type === "clock" || goal.type === "basket" || goal.type === "fake" || goal.type === "card") &&
			mine >= goal.to
		)
			return end(true);
		if (goal.type === "row" && state.row >= goal.to) return end(true);
		if (goal.type === "powers") {
			if (state.used >= goal.to) return end(true);
			if (theirs >= goal.rivalTo) return end(false);
		}
		if (goal.type === "spark") {
			if (mine >= goal.to) return end(true);
			if (theirs >= goal.to) return end(false);
		}
		if (goal.type === "hearts") {
			if (mine >= goal.to) return end(true);
			if (state.wrong >= goal.hearts) return end(false);
		}
		if (goal.type === "wave") {
			if (mine >= goal.to) return end(true);
			if (state.missed >= goal.waves) return end(false);
		}
		if (goal.type === "pile") {
			if (mine >= goal.to) return end(true);
			if (state.stack > goal.most) return end(false);
		}
		if (goal.type === "fire" && state.fire <= 0) return end(false);
		if (goal.type === "ghost" && state.lap === 1 && mine >= goal.to) {
			const total = state.ghost[goal.to - 1] ?? 0,
				slowest = goal.to * GHOST_PAR * TEMPO[speed];
			const scale = Math.min(1, slowest / Math.max(total, 0.1)) * goal.grace[speedIndex] * ease;
			state.ghost = state.ghost.map((time) => time * scale);
			state.lap = 2;
			state.lapTime = 0;
			state.mine = 0;
			// Both laps start with tired teammates, or the second would be no contest
			for (const power of state.powers) power.charge = power.left = 0;
			state.freeze = state.clear = state.clue = state.night = 0;
			return [{ type: "lap" }];
		}
		if (goal.type === "tug") {
			if (push >= goal.lead) return end(true);
			if (push <= -goal.lead) return end(false);
		}
		if (goal.type === "boss") {
			if (push >= goal.lead) return end(true);
			if (push <= -goal.lead) return end(false);
			const phase = Math.max(
				state.phase,
				Math.min(phases.length - 1, Math.floor((Math.max(0, push) / goal.lead) * phases.length)),
			);
			if (phase > state.phase) {
				state.phase = phase;
				if (!state.isWarned) state.nextAttack = Math.min(state.nextAttack, PHASE_GAP);
				return [{ type: "phase", phase }];
			}
		}
		return [];
	}
	/** Interrupts the boss's wind-up, so the attack never comes. */
	function block(): Event[] {
		const now = phases[state.phase];
		if (!now || !state.isWarned || state.attack.length) return [];
		state.isWarned = false;
		state.nextAttack = BLOCK_GAP;
		state.blocked += 1;
		return [{ type: "blocked", kinds: now.kinds }];
	}
	/** Matches count double while a boss's attack is on you, so fighting through it pays. */
	const getValue = () => (goal.type === "boss" && state.attack.length ? 2 : 1);
	return {
		state,
		limit,
		pace,
		phases,
		perCharge,
		getValue,
		/**
		 * For the board. The symbol this deal has to match on (the first deal is 0), or undefined for any other.
		 * When it is any other, the symbol to find must stay off the disks, so that seeing it is never a trick.
		 */
		getWanted: (deal: number) => (goal.type === "find" && plan.includes(deal) ? goal.symbol : undefined),
		/** Symbols on each disk now. */
		getSize() {
			const crowd = [...(level.always ?? []), ...state.attack].find(({ kind }) => kind === "crowd");
			const extra = state.stack + (crowd ? crowd.level + 1 : 0);
			const cleared = state.clear > 0 ? (level.symbols + extra > 5 ? 2 : 1) : 0;
			return Math.max(3, level.symbols + extra - cleared);
		},
		match(): Event[] {
			if (state.won !== null || state.card > 0) return [];
			const value = getValue(),
				blocked = block();
			state.row += 1;
			state.best = Math.max(state.best, state.row);
			if (goal.type === "spark") state.holder = "me";
			else if (goal.type !== "find" || plan.includes(state.found)) state.mine += 1;
			state.found += 1;
			if (goal.type === "boss" || goal.type === "tug") state.push += value;
			if (goal.type === "wave") state.wave = goal.every[speedIndex] * ease;
			if (goal.type === "fire") state.fire = Math.min(1, state.fire + FIRE.log);
			if (goal.type === "pile") state.stack = Math.max(0, state.stack - goal.off);
			if (goal.type === "card") state.card = CARD_SECONDS;
			if (goal.type === "ghost" && state.lap === 1) state.ghost.push(state.lapTime);
			// Everybody who isn't busy gets some charge
			for (const power of state.powers) if (power.left <= 0) power.charge = Math.min(perCharge, power.charge + 1);
			return [...blocked, ...check()];
		},
		miss(): Event[] {
			if (state.won !== null || state.card > 0) return [];
			state.wrong += 1;
			state.row = 0;
			if (goal.type === "basket") state.mine = Math.max(0, state.mine - goal.tip);
			if (goal.type === "boss" || goal.type === "tug") state.push -= 1;
			if (goal.type === "fire") state.fire -= FIRE.water;
			if (goal.type === "card") state.card = CARD_SECONDS;
			return check();
		},
		use(index: number): Event[] | undefined {
			const power = state.powers[index];
			if (!power || power.charge < perCharge || state.card > 0 || power.left > 0 || state.won !== null)
				return undefined;
			power.charge = 0;
			state.used += 1;
			power.as = power.kind === "decree" ? (BORROWED[Math.floor(random() * BORROWED.length)] ?? "spin") : power.kind;
			if (power.kind === "clear") {
				state.clear = POWER_SECONDS;
				power.left = POWER_SECONDS;
			} else if (power.kind === "clue") {
				state.clue = CLUE_SECONDS;
				power.left = CLUE_SECONDS;
			} else if (power.kind === "night") {
				state.night = NIGHT_SECONDS;
				power.left = NIGHT_SECONDS;
				return [...block(), ...check()];
			} else if (!pace) {
				// Nobody to slow down, so whatever is chasing the player waits
				state.freeze = power.left = goal.type === "ghost" ? GHOST_WAIT * TEMPO[speed] : FREEZE_SECONDS;
			} else {
				// The King can't choose, so what he borrows lasts longer
				power.left = power.kind === "decree" ? DECREE_SECONDS : POWER_SECONDS;
				return [...block(), ...check()];
			}
			return check();
		},
		tick(seconds: number): Event[] {
			if (state.won !== null) return [];
			const events: Event[] = [];
			state.elapsed += seconds;
			if (state.card > 0) {
				state.card = Math.max(0, state.card - seconds);
				return [];
			}
			for (const power of state.powers) power.left = Math.max(0, power.left - seconds);
			state.clear = Math.max(0, state.clear - seconds);
			state.clue = Math.max(0, state.clue - seconds);
			const isAsleep = state.night > 0,
				isWaiting = isAsleep || state.freeze > 0;
			state.night = Math.max(0, state.night - seconds);
			if (!isAsleep) state.freeze = Math.max(0, state.freeze - seconds);
			// By the fire time is a friend, so it never waits
			if (limit && (!isWaiting || goal.type === "fire")) state.time = Math.max(0, state.time - seconds);
			if (!isWaiting || state.lap === 1) state.lapTime += seconds;
			if (goal.type === "ghost" && state.lap === 2)
				state.theirs = state.ghost.filter((time) => time <= state.lapTime).length;
			if (goal.type === "fire" && !isWaiting) {
				state.fire -= seconds / (goal.lasts[speedIndex] * ease);
				state.low = Math.min(state.low, state.fire);
			}
			if (goal.type === "wave" && !isWaiting) {
				state.wave -= seconds;
				if (state.wave <= 0) {
					state.wave = goal.every[speedIndex] * ease;
					state.missed += 1;
					events.push({ type: "wave" });
				}
			}
			if (goal.type === "pile" && !isWaiting) {
				nextStack -= seconds;
				if (nextStack <= 0) {
					nextStack = goal.every[speedIndex] * ease;
					state.stack += 1;
					state.tallest = Math.max(state.tallest, state.stack);
				}
			}
			if (level.gust && !isAsleep) {
				nextGust -= seconds;
				if (nextGust <= 0) {
					if (state.attack.length) {
						state.attack = [];
						nextGust = GUST_GAP;
						events.push({ type: "gustEnds" });
					} else {
						const kind =
							level.gust === "decree" ? (BORROWED[Math.floor(random() * BORROWED.length)] ?? "spin") : level.gust;
						state.attack = [{ kind, level: 1 }];
						// Slow players need longer to see what a power does
						nextGust = GUST_SECONDS * Math.max(1, TEMPO[speed]);
						events.push({ type: "gust", kinds: [kind] });
					}
				}
			}
			if (goal.type === "spark" && state.holder) {
				if (state.holder === "me") state.mine += seconds;
				else if (!isAsleep) state.theirs += seconds;
			}
			if (!isAsleep) work -= seconds / getSlow();
			if (work <= 0) {
				work = nextPace();
				if (goal.type === "spark") state.holder = "rival";
				else if (goal.type !== "find" || plan.includes(rivalFound)) state.theirs += 1;
				rivalFound += 1;
				if (goal.type === "boss" || goal.type === "tug") state.push -= 1;
				events.push({ type: "rival" });
			}
			const now = phases[state.phase];
			if (now) {
				if (state.attack.length) {
					state.attackLeft -= seconds;
					if (state.attackLeft <= 0) {
						state.attack = [];
						state.nextAttack = ATTACK_GAP;
						state.isWarned = false;
						events.push({ type: "attackEnds" });
					}
				} else if (!isAsleep) {
					state.nextAttack -= seconds;
					if (!state.isWarned && state.nextAttack <= WARN_SECONDS) {
						state.isWarned = true;
						events.push({ type: "warn", kinds: now.kinds });
					}
					if (state.nextAttack <= 0) {
						state.attack = now.kinds.map((kind) => ({ kind, level: now.level }));
						state.attackLeft = ATTACK_SECONDS;
						events.push({ type: "attack", kinds: now.kinds });
					}
				}
			}
			events.push(...check());
			if (state.won === null && limit && state.time <= 0)
				events.push(...end(goal.type === "fire" || ((goal.type === "boss" || goal.type === "tug") && state.push > 0)));
			return events;
		},
		/** One star for winning, one for hardly any wrong taps, one for winning with room to spare. */
		getStars() {
			if (!state.won) return { won: false, careful: false, fast: false, count: 0 };
			const careful = state.wrong <= 1;
			return { won: true, careful, fast: isFast(), count: 1 + Number(careful) + Number(isFast()) };
		},
	};
	function isFast() {
		switch (goal.type) {
			case "boss":
				return state.time > BOSS_SECONDS * 0.4;
			case "tug":
				return state.time > TUG_SECONDS * 0.4;
			case "powers":
				return state.theirs <= goal.rivalTo * 0.6;
			case "race":
			case "spark":
				return state.theirs <= goal.to / 2;
			case "find":
			case "ghost":
				return state.theirs <= goal.to - 2;
			case "wave":
				return state.missed === 0;
			case "fire":
				return state.low >= 0.3;
			case "pile":
				return state.tallest <= goal.most / 2;
			default:
				return state.time >= limit * 0.3;
		}
	}
}
/** One line of progress, for the footer and for screen readers. */
export function getProgress(level: Level, state: Round["state"]) {
	const { goal } = level;
	const { mine, theirs, time } = state;
	switch (goal.type) {
		case "find":
			return `You ${mine} of ${goal.to}, rival ${theirs}`;
		case "hearts":
			return `${mine} of ${goal.to}, ${goal.hearts - state.wrong} left to lose`;
		case "tug":
			return state.push > 0 ? `${state.push} ahead` : state.push < 0 ? `${-state.push} behind` : "Even";
		case "wave":
			return `${mine} of ${goal.to}, missed ${state.missed} of ${goal.waves}`;
		case "fire":
			return `${Math.ceil(time)} seconds to go`;
		case "pile":
			return `${mine} of ${goal.to}, stack ${state.stack} of ${goal.most}`;
		case "card":
			return state.card > 0 ? "Remember this one" : `${mine} of ${goal.to}`;
		case "ghost":
			return state.lap === 1 ? `First lap: ${mine} of ${goal.to}` : `You ${mine}, ghost ${theirs}`;
		case "boss":
			return "Match to push the star";
		case "powers":
			return `${state.used} of ${goal.to} powers`;
		case "row":
			return `${state.row} of ${goal.to} in a row`;
		case "spark":
			return `${Math.floor(mine)} of ${goal.to} seconds`;
		default:
			return `${mine} of ${goal.to}`;
	}
}
/** What a win and a loss say. The others keep "You did it" and "Time is up". */
export const ENDINGS: Partial<Record<Goal["type"], { win: string; loss: string }>> = {
	find: { win: "You found them all", loss: "Your rival found them first" },
	hearts: { win: "Steady hands", loss: "Too many wrong taps" },
	tug: { win: "You pulled it over", loss: "Your rival pulled harder" },
	wave: { win: "You beat the waves", loss: "Too many got past you" },
	fire: { win: "Still glowing", loss: "It went out" },
	pile: { win: "Still standing", loss: "It toppled over" },
	card: { win: "What a memory", loss: "Time is up" },
	ghost: { win: "Faster than yourself", loss: "Your first lap was faster" },
};
