import type { NextConfig } from "next";

/**
 * Files in /public aren't fingerprinted, so they can't be cached forever.
 * Browsers keep them for 30 days, then keep serving the cached copy while they
 * check for a new one in the background, so a returning player never waits.
 */
const STATIC_ASSET_CACHE_CONTROL = "public, max-age=2592000, stale-while-revalidate=31536000";

const nextConfig: NextConfig = {
	reactCompiler: true,
	async headers() {
		return ["/images/:path*", "/fonts/:path*", "/sounds/:path*"].map((source) => ({
			source,
			headers: [{ key: "Cache-Control", value: STATIC_ASSET_CACHE_CONTROL }],
		}));
	},
};

export default nextConfig;
