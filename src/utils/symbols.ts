/** Number of symbol images in /public/images/symbols (1.svg ... 100.svg). */
export const TOTAL_SYMBOLS = 100;

/** Symbols are stored 0-based in a deck and 1-based on disk. */
export function getSymbolSrc(symbolIndex: number) {
	return `/images/symbols/${symbolIndex + 1}.svg`;
}

export function getDeckSymbolSrcs(deck: Record<number, number[]>) {
	return [...new Set(Object.values(deck).flat())].map(getSymbolSrc);
}

export function getAllSymbolSrcs() {
	return Array.from({ length: TOTAL_SYMBOLS }, (_, index) => getSymbolSrc(index));
}
