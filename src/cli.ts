/**
 * CLI entry point for the D1 seeder
 */

import { Command } from "commander";
import {
	parseWranglerConfig,
	getD1DatabasesForEnv,
	validateD1Database,
} from "./parser.js";
import { getLocalDevDatabaseId } from "./dev-detector.js";
import { exportD1Database } from "./wrangler.js";
import { convertSQLToSQLite } from "./converter.js";
import { saveDatabaseToMiniflare, cleanupTempFiles } from "./filesystem.js";
import {
	ConfigError,
	WranglerError,
	ConversionError,
	FileSystemError,
} from "./errors.js";

const program = new Command();

program
	.name("cf-seed")
	.description("Seed local D1 databases from remote Cloudflare environments")
	.version("0.1.0")
	.option(
		"--from <env>",
		"Source environment (seed|staging|production). If not provided, uses base configuration."
	)
	.option("--config <path>", "Path to wrangler.toml", "wrangler.toml")
	.option("--force", "Overwrite existing database files", false)
	.helpOption("-h, --help", "Display help for command")
	.action(async (options) => {
		const tempFiles: string[] = [];

		try {
			const envName = options.from || "default";
			console.log(
				`🌱 Starting D1 database seeding from environment: ${
					envName === "default" ? "base configuration" : envName
				}`
			);

			// Parse wrangler.toml
			console.log(`📖 Reading configuration from ${options.config}...`);
			const config = parseWranglerConfig(options.config);

			// Get D1 databases for the specified environment (or base if not provided)
			const databases = getD1DatabasesForEnv(config, envName);

			if (databases.length === 0) {
				console.log("⚠️  No D1 databases found in configuration");
				process.exit(0);
			}

			console.log(`📦 Found ${databases.length} database(s) to seed`);

			// Process each database
			for (const database of databases) {
				try {
					validateD1Database(database);

					// Get local dev database ID (the one used when running local dev)
					const localDbId = getLocalDevDatabaseId(
						config,
						database.binding
					);

					if (localDbId) {
						console.log(
							`\n🔄 Processing database: ${database.database_name} (${database.database_id})`
						);
						console.log(
							`  📍 Will save as: ${localDbId}.sqlite (matching local dev environment)`
						);
					} else {
						console.log(
							`\n🔄 Processing database: ${database.database_name} (${database.database_id})`
						);
					}

					// Export from remote
					console.log(`  📥 Exporting from remote environment...`);
					const sqlFilePath = await exportD1Database(
						database,
						envName === "default" ? undefined : envName
					);
					tempFiles.push(sqlFilePath);

					// Convert SQL to SQLite
					console.log(`  🔄 Converting SQL to SQLite...`);
					const sqliteFilePath = await convertSQLToSQLite(
						sqlFilePath,
						database
					);
					tempFiles.push(sqliteFilePath);

					// Save to Miniflare location using local dev database ID
					console.log(`  💾 Saving to local Miniflare storage...`);
					const finalPath = await saveDatabaseToMiniflare(
						sqliteFilePath,
						database,
						options.force,
						undefined,
						localDbId || undefined
					);

					console.log(
						`  ✅ Successfully seeded database to ${finalPath}`
					);
				} catch (error) {
					if (error instanceof ConfigError) {
						console.error(
							`  ❌ Configuration error: ${error.message}`
						);
						process.exit(1);
					} else if (error instanceof WranglerError) {
						console.error(`  ❌ Wrangler error: ${error.message}`);
						process.exit(1);
					} else if (error instanceof ConversionError) {
						console.error(
							`  ❌ Conversion error: ${error.message}`
						);
						process.exit(1);
					} else if (error instanceof FileSystemError) {
						console.error(
							`  ❌ File system error: ${error.message}`
						);
						process.exit(1);
					} else {
						console.error(
							`  ❌ Unexpected error: ${(error as Error).message}`
						);
						process.exit(1);
					}
				}
			}

			// Cleanup temporary files
			console.log(`\n🧹 Cleaning up temporary files...`);
			await cleanupTempFiles(tempFiles);

			console.log(`\n✨ Seeding completed successfully!`);
		} catch (error) {
			// Cleanup on error
			await cleanupTempFiles(tempFiles);

			if (error instanceof ConfigError) {
				console.error(`❌ Configuration error: ${error.message}`);
				process.exit(1);
			} else {
				console.error(
					`❌ Unexpected error: ${(error as Error).message}`
				);
				process.exit(1);
			}
		}
	});

export function runCLI() {
	program.parse();
}
