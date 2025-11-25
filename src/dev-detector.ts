/**
 * Detect local development environment from package.json
 */

import { readFileSync } from "fs";
import { resolve } from "path";
import type { ParsedConfig } from "./types.js";
import { ConfigError } from "./errors.js";

/**
 * Parse package.json and extract dev script
 */
function getDevScript(projectRoot?: string): string | null {
	const root = projectRoot || process.cwd();
	const packageJsonPath = resolve(root, "package.json");

	try {
		const content = readFileSync(packageJsonPath, "utf-8");
		const packageJson = JSON.parse(content);
		return packageJson.scripts?.dev || null;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") {
			return null;
		}
		return null;
	}
}

/**
 * Extract environment from wrangler dev command
 * Supports: wrangler dev, wrangler dev --env staging, npm run dev, bun run dev, etc.
 */
export function detectLocalDevEnvironment(
	projectRoot?: string
): string | null {
	const devScript = getDevScript(projectRoot);
	if (!devScript) {
		return null;
	}

	// Look for --env flag in the command (supports --env staging, --env=staging, etc.)
	const envMatch = devScript.match(/--env[=\s]+(\w+)/);
	if (envMatch) {
		return envMatch[1];
	}

	// If no --env flag, check if it's calling wrangler dev (defaults to base)
	// This handles: wrangler dev, npx wrangler dev, bun run wrangler dev, etc.
	if (devScript.includes("wrangler dev") || devScript.includes("wrangler.dev")) {
		return "default";
	}

	return null;
}

/**
 * Get the database ID that matches the local dev environment
 * This is the database ID that will be used when running local dev
 */
export function getLocalDevDatabaseId(
	config: ParsedConfig,
	binding: string,
	projectRoot?: string
): string | null {
	const localEnv = detectLocalDevEnvironment(projectRoot);
	const envName = localEnv || "default";

	// Get databases for the local dev environment
	const databases =
		envName === "default"
			? config.base.d1_databases || []
			: config.environments[envName]?.d1_databases ||
			  config.base.d1_databases ||
			  [];

	// Find database with matching binding
	const db = databases.find((d) => d.binding === binding);
	return db?.database_id || null;
}
