/**
 * Everything the map does without: the board, the stage, the shadows and the power-ups. It is downloaded once
 * the map is on the screen. These names are filled in then, so `loadLevel` has to be done before they are used.
 */
export let Stage: typeof import("./level").Stage;
export let warmWorld: typeof import("./level").warmWorld;
export let Board: typeof import("./level").Board;
export let SHADOWS: typeof import("./level").SHADOWS;
export let REVEAL: number;
export let TURN: number;
export let revealFx: typeof import("./level").revealFx;
export let Film: typeof import("./level").Film;
export let SCENES: typeof import("./level").SCENES;
export let FILM_IDS: string[];
export let loadFilms: typeof import("./level").loadFilms;
export let cutIn: typeof import("./level").cutIn;
export let celebrate: typeof import("./level").celebrate;
export let clearEffects: typeof import("./level").clearEffects = () => {};
export let showPoints: typeof import("./level").showPoints;
export let boo: typeof import("./level").boo;
export let cheer: typeof import("./level").cheer;
export type Stage = import("./level").Stage;
export type Film = import("./level").Film;
export type Board = import("./level").Board;

let loading: Promise<void> | undefined,
	isHere = false;
/** Nothing to wait for when it is here. */
export function loadLevel() {
	if (isHere) return undefined;
	loading ??= import("./level").then(
		(level) => {
			({ Stage, warmWorld, Board, SHADOWS, REVEAL, TURN, revealFx, Film, SCENES, FILM_IDS } = level);
			({ loadFilms, cutIn, celebrate, clearEffects, showPoints, boo, cheer } = level);
			isHere = true;
		},
		(error) => {
			// Tried again the next time it is needed
			loading = undefined;
			throw error;
		},
	);
	return loading;
}
