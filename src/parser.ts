/**
 * Parser for wrangler.toml configuration files
 */

import { readFileSync } from "fs";
import { join, resolve } from "path";
import { parse } from "@iarna/toml";
import type {
	WranglerConfig,
	ParsedConfig,
	D1Database,
	Environment,
} from "./types.js";
import { ConfigError } from "./errors.js";

/**
 * Read and parse wrangler.toml file
 */
export function readWranglerConfig(configPath?: string): WranglerConfig {
	const path = configPath
		? resolve(configPath)
		: resolve(process.cwd(), "wrangler.toml");

	try {
		const content = readFileSync(path, "utf-8");
		return parse(content) as WranglerConfig;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") {
			throw new ConfigError(`wrangler.toml not found at ${path}`);
		}
		throw new ConfigError(
			`Failed to parse wrangler.toml: ${(error as Error).message}`
		);
	}
}

/**
 * Parse wrangler.toml and extract structured configuration
 */
export function parseWranglerConfig(configPath?: string): ParsedConfig {
	const config = readWranglerConfig(configPath);

	const base = {
		name: config.name,
		account_id: config.account_id,
		d1_databases: config.d1_databases || [],
		kv_namespaces: config.kv_namespaces || [],
		r2_buckets: config.r2_buckets || [],
	};

	const environments: Record<string, Environment> = {};

	if (config.env) {
		for (const [envName, envConfig] of Object.entries(config.env)) {
			environments[envName] = {
				...envConfig,
				d1_databases: envConfig.d1_databases || [],
				kv_namespaces: envConfig.kv_namespaces || [],
				r2_buckets: envConfig.r2_buckets || [],
			};
		}
	}

	return { base, environments };
}

/**
 * Get D1 databases for a specific environment
 * Merges base config with environment-specific overrides
 */
export function getD1DatabasesForEnv(
	config: ParsedConfig,
	envName: string
): D1Database[] {
	if (!envName || envName === "default") {
		return config.base.d1_databases || [];
	}

	const env = config.environments[envName];
	if (!env) {
		throw new ConfigError(
			`Environment '${envName}' not found in wrangler.toml`
		);
	}

	// Merge base databases with environment-specific ones
	const baseDatabases = config.base.d1_databases || [];
	const envDatabases = env.d1_databases || [];

	// If environment has d1_databases defined, use them (they override base)
	// Otherwise, use base databases
	return envDatabases.length > 0 ? envDatabases : baseDatabases;
}

/**
 * Validate that required fields are present in D1 database config
 */
export function validateD1Database(db: D1Database): void {
	if (!db.database_id) {
		throw new ConfigError(
			`D1 database '${
				db.binding || db.database_name || "unknown"
			}' is missing database_id`
		);
	}
	if (!db.database_name) {
		throw new ConfigError(
			`D1 database '${
				db.binding || db.database_id || "unknown"
			}' is missing database_name`
		);
	}
}
