/**
 * The build Vercel runs. With a Convex deploy key it also deploys the Convex functions and
 * points the site at them. Without one it builds the site alone, and online battles are
 * available only if NEXT_PUBLIC_CONVEX_URL is set.
 */
import { spawnSync } from "node:child_process";

const [command, ...args] = process.env.CONVEX_DEPLOY_KEY
	? ["pnpm", "exec", "convex", "deploy", "--cmd", "pnpm build", "--cmd-url-env-var-name", "NEXT_PUBLIC_CONVEX_URL"]
	: ["pnpm", "build"];

process.exit(spawnSync(command, args, { stdio: "inherit" }).status ?? 1);
