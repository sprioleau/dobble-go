/** What every mode gives the screen: something to run each frame and a snapshot to draw. */
export type GameView = {
	isOver: boolean;
	/** Speeds the music up. */
	tempo?: number;
	/** The number to show before play starts, or 0. */
	count?: number;
};

export type Game<View extends GameView> = {
	tick: (seconds: number) => void;
	getView: () => View;
	setStopped: (isStopped: boolean) => void;
	destroy: () => void;
};
