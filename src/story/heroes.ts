/** Who can be the hero. */
import type { Power } from "./rules";

/** The boss of each world. */
export const BOSS_IDS = ["dizzy", "flick", "twins", "iris", "zap", "king"] as const;
export type BossId = (typeof BOSS_IDS)[number];
export type HeroId = "slice" | BossId;
export const OUTFITS = 3;
/** `world`: whose boss they are, and so when they can be chosen. `power`: what they bring along. The King has none of his own. */
export const HEROES: { id: HeroId; name: string; world?: number; power?: Power; outfits: [string, string, string] }[] =
	[
		{ id: "slice", name: "Slice", power: "clear", outfits: ["Classic", "Chef", "Astronaut"] },
		{ id: "dizzy", name: "Dizzy", world: 0, power: "spin", outfits: ["Classic", "Roller derby", "Disco star"] },
		{ id: "flick", name: "Flick", world: 1, power: "blink", outfits: ["Classic", "Firefighter", "Camp scout"] },
		{ id: "twins", name: "The twins", world: 2, power: "swap", outfits: ["Classic", "Sailors", "Wizards"] },
		{ id: "iris", name: "Iris", world: 3, power: "spotlight", outfits: ["Classic", "Second look", "Third look"] },
		{ id: "zap", name: "Zap", world: 4, power: "jitter", outfits: ["Classic", "Second look", "Third look"] },
		{ id: "king", name: "The King", world: 5, outfits: ["Classic", "Second look", "Third look"] },
	];
export const getHero = (id: HeroId) => HEROES.find((hero) => hero.id === id) ?? HEROES[0]!;
/** A hero has to be beaten as a boss first. */
export const canPlay = (id: HeroId, isBeaten: (world: number) => boolean) => {
	const { world } = getHero(id);
	return world === undefined || isBeaten(world);
};
/** Nobody fights themselves: when the hero is this world's boss, Slice is the rival. */
export const getRivalId = (world: number, hero: HeroId): HeroId =>
	BOSS_IDS[world] === hero ? "slice" : (BOSS_IDS[world] ?? "slice");
