/**
 * SQL to SQLite database converter
 */

import { readFileSync } from "fs";
import { createDatabase } from "./sqlite-adapter.js";
import type { D1Database } from "./types.js";
import { ConversionError } from "./errors.js";

/**
 * Clean SQL content according to Cloudflare D1 import requirements
 * - Remove BEGIN TRANSACTION and COMMIT statements
 * - Remove _cf_KV table creation
 */
export function cleanSQL(sql: string): string {
	let cleaned = sql;

	// Remove BEGIN TRANSACTION
	cleaned = cleaned.replace(/^BEGIN TRANSACTION;?\s*/gim, "");

	// Remove COMMIT;
	cleaned = cleaned.replace(/^COMMIT;?\s*/gim, "");

	// Remove _cf_KV table creation
	cleaned = cleaned.replace(
		/CREATE TABLE\s+_cf_KV\s*\([^)]+\)\s*WITHOUT\s+ROWID;?\s*/gim,
		""
	);

	return cleaned.trim();
}

/**
 * Convert SQL export file to SQLite database file
 */
export async function convertSQLToSQLite(
	sqlFilePath: string,
	database: D1Database
): Promise<string> {
	try {
		// Read and clean SQL file
		const sqlContent = readFileSync(sqlFilePath, "utf-8");
		const cleanedSQL = cleanSQL(sqlContent);

		if (!cleanedSQL) {
			throw new ConversionError("SQL file is empty after cleaning");
		}

		// Create temporary SQLite database
		const tempDbPath = sqlFilePath.replace(".sql", ".sqlite");
		const db = createDatabase(tempDbPath);

		try {
			// Split SQL into individual statements
			// Handle multi-line statements and semicolons
			const statements = cleanedSQL
				.split(";")
				.map((s) => s.trim())
				.filter((s) => s.length > 0 && !s.startsWith("--"));

			// Execute each statement
			for (const statement of statements) {
				if (statement.length === 0) continue;

				try {
					db.run(statement);
				} catch (error) {
					// Skip errors for statements that might not be compatible
					// Log but continue
					console.warn(
						`Warning: Failed to execute statement: ${statement.substring(
							0,
							50
						)}...`
					);
					console.warn(`Error: ${(error as Error).message}`);
				}
			}
		} finally {
			db.close();
		}

		return tempDbPath;
	} catch (error) {
		if (error instanceof ConversionError) {
			throw error;
		}
		throw new ConversionError(
			`Failed to convert SQL to SQLite: ${(error as Error).message}`,
			error as Error
		);
	}
}
