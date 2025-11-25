/**
 * TypeScript type definitions for wrangler.toml structure
 */

export interface D1Database {
	binding: string;
	database_name: string;
	database_id: string;
}

export interface KVNamespace {
	binding: string;
	id: string;
}

export interface R2Bucket {
	binding: string;
	bucket_name: string;
}

export interface Environment {
	name?: string;
	d1_databases?: D1Database[];
	kv_namespaces?: KVNamespace[];
	r2_buckets?: R2Bucket[];
	[key: string]: unknown;
}

export interface WranglerConfig {
	name?: string;
	account_id?: string;
	d1_databases?: D1Database[];
	kv_namespaces?: KVNamespace[];
	r2_buckets?: R2Bucket[];
	env?: Record<string, Environment>;
	[key: string]: unknown;
}

export interface ParsedConfig {
	base: {
		name?: string;
		account_id?: string;
		d1_databases?: D1Database[];
		kv_namespaces?: KVNamespace[];
		r2_buckets?: R2Bucket[];
	};
	environments: Record<string, Environment>;
}

export interface SeederOptions {
	from: string;
	config?: string;
	force?: boolean;
}
