/** Who can be the hero. */
import type { Power } from "./rules";

/** The boss of each world. */
export const BOSS_IDS = ["dizzy", "flick", "twirl", "twins", "snap", "iris", "patty", "ace", "zap", "king"] as const;
export type BossId = (typeof BOSS_IDS)[number];
export type HeroId = "slice" | "dot" | "hoot" | BossId;
export const OUTFITS = 3;
/** `world`: whose boss they are, and so when they can be chosen. `power`: what they bring along. */
export const HEROES: { id: HeroId; name: string; world?: number; power?: Power; outfits: [string, string, string] }[] =
	[
		{ id: "slice", name: "Slice", power: "clear", outfits: ["Classic", "Chef", "Astronaut"] },
		{ id: "dot", name: "Dot", power: "clue", outfits: ["Detective", "Space explorer", "Gala night"] },
		{ id: "hoot", name: "Hoot", power: "night", outfits: ["Ninja", "Wizard", "Pilot"] },
		{ id: "dizzy", name: "Dizzy", world: 0, power: "spin", outfits: ["Classic", "Roller derby", "Disco star"] },
		{ id: "flick", name: "Flick", world: 1, power: "blink", outfits: ["Classic", "Firefighter", "Camp scout"] },
		{ id: "twirl", name: "Twirl", world: 2, power: "wiggle", outfits: ["Classic", "Surfer", "Night market chef"] },
		{ id: "twins", name: "The twins", world: 3, power: "swap", outfits: ["Classic", "Sailors", "Wizards"] },
		{ id: "snap", name: "Snap", world: 4, power: "decoy", outfits: ["Classic", "Film director", "Tourist"] },
		{ id: "iris", name: "Iris", world: 5, power: "spotlight", outfits: ["Classic", "Sea captain", "Stargazer"] },
		{ id: "patty", name: "Patty", world: 6, power: "crowd", outfits: ["Classic", "Diner waiter", "Superhero"] },
		{ id: "ace", name: "Ace", world: 7, power: "shuffle", outfits: ["Classic", "Joker", "Stage star"] },
		{ id: "zap", name: "Zap", world: 8, power: "jitter", outfits: ["Classic", "Builder", "Rock star"] },
		{ id: "king", name: "The King", world: 9, power: "decree", outfits: ["Classic", "Pyjamas", "Royal knight"] },
	];
export const getHero = (id: HeroId) => HEROES.find((hero) => hero.id === id) ?? HEROES[0]!;
/** Slice's power, or the one a hero has instead of it, so that nobody starts with more than Slice does. */
export const getFirstPower = (id: HeroId): Power => {
	const { power } = getHero(id);
	return power === "clue" || power === "night" || power === "decree" ? power : "clear";
};
/** A hero has to be beaten as a boss first. */
export const canPlay = (id: HeroId, isBeaten: (world: number) => boolean) => {
	const { world } = getHero(id);
	return world === undefined || isBeaten(world);
};
/** Nobody fights themselves: when the hero is this world's boss, Slice is the rival. */
export const getRivalId = (world: number, hero: HeroId): HeroId =>
	BOSS_IDS[world] === hero ? "slice" : (BOSS_IDS[world] ?? "slice");
