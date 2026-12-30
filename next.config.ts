import type { NextConfig } from "next";

/**
 * The game's symbols, sounds, fonts and code are fingerprinted by the build, so
 * Next.js already has browsers and Vercel's CDN keep them forever.
 * Files in /public aren't fingerprinted, so they can't be cached forever.
 * Browsers keep them for 30 days, then keep serving the cached copy while they
 * check for a new one in the background, so a returning player never waits.
 */
const STATIC_ASSET_CACHE_CONTROL = "public, max-age=2592000, stale-while-revalidate=31536000";

const nextConfig: NextConfig = {
	reactCompiler: true,
	async redirects() {
		return [
			// Links from before there were modes
			{
				source: "/play",
				has: [{ type: "query", key: "difficulty", value: "intermediate" }],
				destination: "/play/timed/medium",
				permanent: false,
			},
			{ source: "/play", destination: "/play/timed/easy", permanent: false },
		];
	},
	async headers() {
		return [
			{
				source: "/images/:path*",
				headers: [{ key: "Cache-Control", value: STATIC_ASSET_CACHE_CONTROL }],
			},
			{
				source: "/music/:path*",
				headers: [{ key: "Cache-Control", value: STATIC_ASSET_CACHE_CONTROL }],
			},
			// Story mode asks for its music by a hash of what is in the file
			{
				source: "/music/:path*",
				has: [{ type: "query", key: "v" }],
				headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
			},
		];
	},
};

export default nextConfig;
