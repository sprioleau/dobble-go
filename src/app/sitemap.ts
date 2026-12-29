import type { MetadataRoute } from "next";
import { baseUrl } from "@/seo";

/** The pages worth finding in a search. Games themselves are reached from the menu. */
const PATHS = ["/", "/battle", "/how-to-play", "/leaderboard", "/story"];

export default function sitemap(): MetadataRoute.Sitemap {
	return PATHS.map((path) => ({ url: new URL(path, baseUrl).href }));
}
