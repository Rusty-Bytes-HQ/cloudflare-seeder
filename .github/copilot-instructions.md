This repository: rustybytes-cloudflare-seeder — a small TypeScript CLI (Bun-first) to export Cloudflare D1 databases and save them to local Miniflare storage.

Quick orientation (what matters to an AI coding agent)
- Runtime: Bun (TypeScript). The project runs scripts directly (no build step); main entry is `index.ts` and `src/` contains implementation.
- Primary flow: parse `wrangler.toml` -> run `wrangler d1 export` -> convert SQL -> save to `.wrangler/state/...` for Miniflare. See README and the code in `src/`.
- Key files:
  - `src/cli.ts` — CLI entry + error handling and orchestration. Use this to understand how options map to behavior (`--from`, `--config`, `--force`).
  - `src/parser.ts` — `parseWranglerConfig`, `getD1DatabasesForEnv`, `validateD1Database`.
  - `src/wrangler.ts` — runs `npx wrangler d1 export ...` using `execa`; creates a temp dir for outputs.
  - `src/converter.ts` — cleans SQL and writes a `.sqlite` with Bun's `Database` API (`bun:sqlite`). It splits on semicolons and skips incompatible statements.
  - `src/filesystem.ts` — path generation and copying into `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/<dbid>.sqlite`.
  - `src/dev-detector.ts` — derives which env is used by local dev from `package.json` `scripts.dev` (parses `--env` flag) so filenames match Wrangler's expectations.
  - `README.md` — authoritative user-facing docs with workflow diagrams and troubleshooting. Use examples from here when proposing CLI help text or doc updates.

What the agent should do when editing code
- Preserve the public CLI contract. `index.ts` / `package.json` declare the bin name `cf-seed` and the program options in `src/cli.ts`. Keep flags and behavior stable unless changing the CLI is part of the task.
- Keep OS paths relative to project root and respect `process.cwd()` usage in the code. The repo expects to be executed from the worker project root (where `wrangler.toml` lives).
- Don't modify `README.md` content unless explicitly asked; it is the current source of truth for user workflows.

Project-specific conventions and gotchas (from code)
- Bun-first environment: code uses `bun:sqlite` in `src/converter.ts`. If you add tests or development helpers, ensure Bun-compatible runtime or add a conditional fallback for Node (avoid changing runtime unless requested).
- Wrangling `wrangler` calls: `src/wrangler.ts` executes `npx wrangler d1 export ... --remote --output <path>`. Keep `--remote` and `--output` flags intact. Tests that mock this should stub `execa` or isolate `exportD1Database`.
- Temporary files: the flow accumulates temp paths in `src/cli.ts`'s `tempFiles` array and always calls `cleanupTempFiles` on both success and error paths. Preserve this pattern when adding new temp artifacts.
- SQL cleaning heuristic: `cleanSQL` removes BEGIN/COMMIT and a `_cf_KV` table pattern before executing statements. If changing SQL parsing, update `README.md` troubleshooting about conversion errors.
- Local dev detection: `getLocalDevDatabaseId` relies on `scripts.dev` in `package.json` — not on `wrangler dev` process detection. When changing dev detection, ensure backwards compatibility with current logic.

Testing and running locally (developer workflow)
- Install deps: `bun install` is the primary path. npm/pnpm are supported too (see `README.md`).
- Run CLI locally without installing: `bun run index.ts --from staging` (or via `npx rustybytes-cloudflare-seeder ...`). Use `--config` to point to a test `wrangler.toml` in the repo root.
- To run unit-style tests quickly, prefer small runnable scripts that exercise `parser.ts`, `dev-detector.ts`, and `filesystem.ts` functions rather than end-to-end wrangler exports (which require network and wrangler auth).

Safety notes for automated edits
- Never commit real API tokens or exported SQL files. The repo's README explicitly warns about `.wrangler/` being gitignored — make sure not to add seeded DB files to source control.
- Don't run `wrangler` commands in CI or automated contexts unless explicitly requested and credentials are provided.

Examples agents can use when suggesting changes
- When referring to path handling, cite `src/filesystem.ts::getMiniflareD1Path` and example target: `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/<dbid>.sqlite`.
- When referring to SQL conversion caveats, cite `src/converter.ts::cleanSQL` which removes `BEGIN TRANSACTION`, `COMMIT`, and `_cf_KV` table creation.
- When suggesting CLI option behavior, match `src/cli.ts` — e.g., `--force` prevents the FileSystemError thrown when a destination exists.

Small, safe refactor guidance
- If adding tests, keep them Bun-compatible or add Node-compatible shims for `bun:sqlite` usage (or extract database-writing behind an adapter so unit tests can run without Bun native API).
- If adding logging or telemetry, integrate into `src/cli.ts` orchestration rather than sprinkling console logs in lower-level modules; the CLI currently centralizes user-facing messages.

If you need more info
- I examined: `package.json`, `README.md`, and files inside `src/` (cli.ts, parser.ts, wrangler.ts, converter.ts, filesystem.ts, dev-detector.ts, types.ts, errors.ts).
- If you'd like, I can: add more examples, extract a short test harness, or convert this into a `.github/AGENTS.md` variant. Tell me which and I'll iterate.
