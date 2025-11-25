# D1 Database Seeding Package - First Version

## Overview

Build a CLI tool that seeds local D1 databases from remote Cloudflare environments by:

1. Parsing `wrangler.toml` to discover D1 databases and environment configurations
2. Exporting databases from the specified remote environment using `wrangler d1 export`
3. Converting SQL exports to SQLite database files
4. Placing SQLite files in the correct Miniflare local storage location

## Technical Details

### Local Storage Location

Based on Wrangler/Miniflare conventions:

-   Path: `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/<database_id>.sqlite`
-   Database ID comes from `database_id` field in `wrangler.toml` `[[d1_databases]]` sections

### Export Process

-   Use `wrangler d1 export <database_name> --remote --output=<temp_file>.sql`
-   Convert SQL file to SQLite using sqlite3 CLI or Node.js library
-   Move/rename to final location with database_id as filename

## Implementation Plan

### 1. Project Setup

-   **File**: `package.json`
    -   Add CLI entry point (`bin` field)
    -   Add dependencies: `@iarna/toml` (or similar) for TOML parsing, `better-sqlite3` for SQLite operations, `commander` for CLI
    -   Add script for building/publishing

### 2. TOML Parser Module

-   **File**: `src/parser.ts`
    -   Function to read and parse `wrangler.toml`
    -   Extract D1 database configurations (binding, database_name, database_id)
    -   Extract environment-specific configurations (`[env.<name>]`)
    -   Handle environment inheritance (base config + env overrides)
    -   Return structured config object

### 3. Wrangler Integration

-   **File**: `src/wrangler.ts`
    -   Function to execute `wrangler d1 export` command
    -   Handle environment-specific database names
    -   Export to temporary SQL file
    -   Return path to exported SQL file
    -   Handle authentication (rely on wrangler's existing auth)

### 4. SQL to SQLite Converter

-   **File**: `src/converter.ts`
    -   Function to convert SQL export to SQLite database file
    -   Use `better-sqlite3` or spawn `sqlite3` CLI process
    -   Handle SQL statements (CREATE TABLE, INSERT, etc.)
    -   Clean up SQL file (remove BEGIN TRANSACTION, COMMIT, \_cf_KV table references per Cloudflare docs)
    -   Return path to SQLite file

### 5. File System Operations

-   **File**: `src/filesystem.ts`
    -   Function to ensure `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/` directory exists
    -   Function to copy/move SQLite file to final location with database_id as filename
    -   Handle file overwrites (with optional confirmation or --force flag)
    -   Cleanup temporary files

### 6. CLI Entry Point

-   **File**: `src/cli.ts` or `index.ts`
    -   Parse command-line arguments: `--from <env>`, `--config <path>`, `--force`
    -   Validate environment exists in wrangler.toml
    -   Orchestrate: parse config → export → convert → save
    -   Provide progress feedback and error handling
    -   Exit codes for success/failure

### 7. Error Handling & Validation

-   **File**: `src/errors.ts` or inline
    -   Custom error classes for common failures
    -   Validate wrangler.toml structure
    -   Check for required fields (database_id, database_name)
    -   Handle missing sqlite3 CLI gracefully

### 8. Documentation

-   **File**: `README.md`
    -   Installation instructions
    -   Usage examples
    -   Configuration requirements
    -   Troubleshooting section

## File Structure

```
rustybytes-cloudflare-seeder/
├── src/
│   ├── cli.ts           # Main CLI entry point
│   ├── parser.ts        # wrangler.toml parser
│   ├── wrangler.ts      # Wrangler command execution
│   ├── converter.ts     # SQL to SQLite conversion
│   ├── filesystem.ts    # File operations
│   └── types.ts         # TypeScript type definitions
├── index.ts             # Package entry point (exports or CLI)
├── package.json
├── tsconfig.json
└── README.md
```

## Dependencies Needed

-   `@iarna/toml` or `@ltd/j-toml` - TOML parsing
-   `better-sqlite3` - SQLite operations (or use sqlite3 CLI)
-   `commander` - CLI argument parsing
-   `execa` or `child_process` - Execute wrangler commands
-   TypeScript types for dependencies

## Key Considerations

1. **SQL Export Format**: Cloudflare exports SQL format, need to convert to SQLite
2. **Database ID**: Use `database_id` from wrangler.toml as filename
3. **Environment Handling**: Support `[env.seed]`, `[env.staging]`, `[env.production]` sections
4. **Multiple Databases**: Handle multiple `[[d1_databases]]` entries
5. **Authentication**: Rely on existing wrangler authentication (no need to handle separately)
6. **SQL Cleanup**: Remove `BEGIN TRANSACTION`, `COMMIT`, and `_cf_KV` table per Cloudflare docs

## Testing Strategy

-   Test with sample wrangler.toml files
-   Test with different environment configurations
-   Test SQL to SQLite conversion
-   Test file placement in correct directory structure

## Implementation Todos

-   [ ] **setup-dependencies**: Add required dependencies to package.json (@iarna/toml, better-sqlite3, commander, execa) and configure bin entry point for CLI
-   [ ] **create-types**: Create types.ts with TypeScript interfaces for wrangler.toml structure (D1Database, Environment, Config)
-   [ ] **implement-parser**: Implement parser.ts to read and parse wrangler.toml, extract D1 databases and environment configs
-   [ ] **implement-wrangler**: Implement wrangler.ts to execute wrangler d1 export commands for remote databases
-   [ ] **implement-converter**: Implement converter.ts to convert SQL exports to SQLite files, handling SQL cleanup (remove BEGIN/COMMIT, \_cf_KV table)
-   [ ] **implement-filesystem**: Implement filesystem.ts to create directory structure and save SQLite files with database_id as filename
-   [ ] **implement-cli**: Implement CLI entry point with commander.js to handle --from, --config, --force flags and orchestrate the seeding process
-   [ ] **update-readme**: Update README.md with installation, usage examples, and troubleshooting information
