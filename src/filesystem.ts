/**
 * File system operations for saving SQLite databases to Miniflare storage
 */

import { mkdir, copyFile, access } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import type { D1Database } from "./types.js";
import { FileSystemError } from "./errors.js";

/**
 * Get the Miniflare D1 storage path for a database
 * If localDatabaseId is provided, use that instead of the database's ID
 */
export function getMiniflareD1Path(
	database: D1Database,
	projectRoot?: string,
	localDatabaseId?: string
): string {
	const root = projectRoot || process.cwd();
	const dbId = localDatabaseId || database.database_id;
	return join(
		root,
		".wrangler",
		"state",
		"v3",
		"d1",
		"miniflare-D1DatabaseObject",
		`${dbId}.sqlite`
	);
}

/**
 * Ensure the Miniflare D1 directory exists
 */
export async function ensureMiniflareD1Directory(
	projectRoot?: string
): Promise<string> {
	const root = projectRoot || process.cwd();
	const dirPath = join(
		root,
		".wrangler",
		"state",
		"v3",
		"d1",
		"miniflare-D1DatabaseObject"
	);

	try {
		await mkdir(dirPath, { recursive: true });
		return dirPath;
	} catch (error) {
		throw new FileSystemError(
			`Failed to create directory ${dirPath}: ${
				(error as Error).message
			}`,
			error as Error
		);
	}
}

/**
 * Check if a file exists
 */
export async function fileExists(filePath: string): Promise<boolean> {
	try {
		await access(filePath);
		return true;
	} catch {
		return false;
	}
}

/**
 * Delete a file if it exists
 */
export async function deleteFileIfExists(filePath: string): Promise<void> {
	const { unlink } = await import("fs/promises");
	try {
		if (await fileExists(filePath)) {
			await unlink(filePath);
		}
	} catch (error) {
		// Log but don't throw - deletion failures shouldn't break the process
		console.warn(
			`Warning: Failed to delete file ${filePath}: ${
				(error as Error).message
			}`
		);
	}
}

/**
 * Save SQLite database to Miniflare storage location
 * If localDatabaseId is provided, use that for the filename and delete existing file
 */
export async function saveDatabaseToMiniflare(
	sqliteFilePath: string,
	database: D1Database,
	force: boolean = false,
	projectRoot?: string,
	localDatabaseId?: string
): Promise<string> {
	const targetPath = getMiniflareD1Path(
		database,
		projectRoot,
		localDatabaseId
	);

	// If using local database ID, always delete existing file first
	if (localDatabaseId) {
		await deleteFileIfExists(targetPath);
	} else {
		// Check if file already exists
		if (await fileExists(targetPath)) {
			if (!force) {
				throw new FileSystemError(
					`Database file already exists at ${targetPath}. Use --force to overwrite.`
				);
			}
			await deleteFileIfExists(targetPath);
		}
	}

	// Ensure directory exists
	await ensureMiniflareD1Directory(projectRoot);

	try {
		// Copy SQLite file to target location
		await copyFile(sqliteFilePath, targetPath);
		return targetPath;
	} catch (error) {
		throw new FileSystemError(
			`Failed to copy database file to ${targetPath}: ${
				(error as Error).message
			}`,
			error as Error
		);
	}
}

/**
 * Clean up temporary files
 */
export async function cleanupTempFiles(filePaths: string[]): Promise<void> {
	const { unlink } = await import("fs/promises");

	for (const filePath of filePaths) {
		try {
			if (existsSync(filePath)) {
				await unlink(filePath);
			}
		} catch (error) {
			// Log but don't throw - cleanup failures shouldn't break the process
			console.warn(
				`Warning: Failed to delete temporary file ${filePath}: ${
					(error as Error).message
				}`
			);
		}
	}
}
