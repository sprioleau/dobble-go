"use client";

import { useEffect } from "react";
import { preload } from "react-dom";
import { getAllSymbolSrcs, getDeckSymbolSrcs } from "@/utils/symbols";

/**
 * Decoded images, kept for the life of the page so the browser never drops them
 * from its memory cache. Every card that shows a symbol reuses the same image.
 */
const loadedImages = new Map<string, HTMLImageElement>();

function loadImage(src: string) {
	const existing = loadedImages.get(src);
	if (existing) return existing;

	const image = new Image();
	image.decoding = "async";
	image.src = src;
	image.decode().catch(() => {
		// A failed decode just means the card falls back to loading the image itself
	});
	loadedImages.set(src, image);
	return image;
}

function whenIdle(callback: () => void) {
	if ("requestIdleCallback" in window) {
		const id = window.requestIdleCallback(callback, { timeout: 2000 });
		return () => window.cancelIdleCallback(id);
	}
	const id = setTimeout(callback, 200);
	return () => clearTimeout(id);
}

/**
 * Loads every symbol in the current deck right away, then the rest of the
 * symbol set when the browser is idle, so new cards (and restarts) appear
 * instantly instead of flashing in as their images download.
 */
export default function useSymbolPreloader(deck: Record<number, number[]>) {
	const deckSymbolSrcs = getDeckSymbolSrcs(deck);

	// During render so the <link rel="preload"> tags are part of the first HTML response
	for (const src of deckSymbolSrcs) {
		preload(src, { as: "image", fetchPriority: "high" });
	}

	const deckKey = deckSymbolSrcs.join("|");

	// biome-ignore lint/correctness/useExhaustiveDependencies: deckKey captures the deck's symbols
	useEffect(() => {
		for (const src of deckSymbolSrcs) loadImage(src);

		return whenIdle(() => {
			for (const src of getAllSymbolSrcs()) loadImage(src);
		});
	}, [deckKey]);
}
