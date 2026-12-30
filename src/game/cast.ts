/** The story's cast, as fighters in battles. Only their names and small pictures, never the drawings from story mode. */
import { HEROES } from "@/story/heroes";
import { VERSION } from "./castFaces.json";
import { LOOKS, type Look, type Mood } from "./characters";

/** Everybody from story mode. Somebody new only has to be in HEROES, and then `pnpm faces` draws their pictures. */
export const CAST: readonly { id: string; name: string; world?: number; outfits: readonly string[] }[] = HEROES;
export const getCastMember = (id: string | undefined) => CAST.find((member) => member.id === id);

/** Outfits take the place of an animal's looks, in the same order. */
export const getOutfit = (look: Look) => LOOKS.indexOf(look);
export const getCastFace = (id: string, look: Look, mood: Mood) =>
	`/images/cast/${id}-${getOutfit(look)}-${mood}.svg?v=${VERSION}`;
/** Somebody who has not been beaten yet. */
export const getShadowFace = (id: string) => `/images/cast/${id}-shadow.svg?v=${VERSION}`;
