/**
 * SQLite adapter that uses Bun's native `bun:sqlite` when available,
 * and falls back to `better-sqlite3` in Node environments.
 *
 * Exports a `createDatabase(path)` function that returns an object with
 * `run(sql: string)` and `close()` methods (synchronous API like bun:sqlite).
 */

type AdapterDb = {
  run: (sql: string) => unknown;
  close: () => void;
};

export function createDatabase(path: string): AdapterDb {
  // Try Bun's builtin first
  try {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore - bun:sqlite is only available in Bun runtime
    const { Database } = require("bun:sqlite");
    const db = new Database(path);
    return {
      run: (sql: string) => db.run(sql),
      close: () => db.close(),
    };
  } catch (bunErr) {
    // Not running in Bun or bun:sqlite isn't available. Try better-sqlite3.
    try {
      // require at runtime so package can be published without failing when optional dep missing
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const BetterSqlite3 = require("better-sqlite3");
      const db = new BetterSqlite3(path);
      return {
        run: (sql: string) => db.exec(sql),
        close: () => db.close(),
      };
    } catch (nodeErr) {
      // Neither available — throw a helpful error explaining the runtime requirement
      throw new Error(
        "No SQLite runtime available: please run this CLI with Bun, or install the optional dependency 'better-sqlite3' when using Node."
      );
    }
  }
}

export type { AdapterDb };
