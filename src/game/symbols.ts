import { SYMBOL_ART } from "./symbolArt";

/**
 * Every symbol, decoded and kept for the life of the page. The artwork ships inside the
 * game's own bundle, so dealing a disk never waits on the network or on a decode.
 */
let images: HTMLImageElement[] | undefined;

function getImages() {
	images ??= SYMBOL_ART.map((svg) => {
		const image = new Image();
		image.decoding = "sync";
		image.alt = "";
		image.draggable = false;
		image.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
		return image;
	});
	return images;
}

export const createSymbolImage = (symbol: number) => getImages()[symbol]?.cloneNode() as HTMLImageElement;
export const getSymbolUrl = (symbol: number) => getImages()[symbol]?.src ?? "";

/** Decodes every symbol ahead of time. Resolves when they are all ready to draw. */
export const loadSymbols = () => Promise.allSettled(getImages().map((image) => image.decode()));
