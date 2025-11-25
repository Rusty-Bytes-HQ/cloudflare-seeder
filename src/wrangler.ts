/**
 * Wrangler command execution for D1 database exports
 */

import { execa } from "execa";
import { join } from "path";
import { mkdtemp } from "fs/promises";
import { tmpdir } from "os";
import type { D1Database } from "./types.js";
import { WranglerError } from "./errors.js";

/**
 * Export a D1 database from remote environment to SQL file
 */
export async function exportD1Database(
	database: D1Database,
	envName?: string
): Promise<string> {
	const tempDir = await mkdtemp(join(tmpdir(), "cf-seed-"));
	const outputPath = join(tempDir, `${database.database_name}.sql`);

	const args = [
		"d1",
		"export",
		database.database_name,
		"--remote",
		"--output",
		outputPath,
	];

	// Add environment flag if specified and not default
	if (envName && envName !== "default") {
		args.push("--env", envName);
	}

	try {
		const result = await execa("npx", ["wrangler", ...args], {
			stdio: "inherit",
			cwd: process.cwd(),
		});

		if (result.exitCode !== 0) {
			throw new WranglerError(
				`Failed to export database ${database.database_name}`,
				result.exitCode
			);
		}

		return outputPath;
	} catch (error) {
		if (error instanceof WranglerError) {
			throw error;
		}

		// Check if error has exitCode property (execa error)
		const execaError = error as { exitCode?: number; message: string };
		if (execaError.exitCode !== undefined) {
			throw new WranglerError(
				`Wrangler command failed: ${execaError.message}`,
				execaError.exitCode
			);
		}

		throw new WranglerError(
			`Failed to execute wrangler command: ${(error as Error).message}`
		);
	}
}
