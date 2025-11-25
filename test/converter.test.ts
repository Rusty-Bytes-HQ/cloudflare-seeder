import { strict as assert } from "assert";
import { cleanSQL } from "../dist/src/converter.js";

// Happy path: removes BEGIN and COMMIT and _cf_KV table creation
const raw = `BEGIN TRANSACTION;
CREATE TABLE foo (id INTEGER PRIMARY KEY);
CREATE TABLE _cf_KV (k TEXT) WITHOUT ROWID;
INSERT INTO foo (id) VALUES (1);
COMMIT;`;

const cleaned = cleanSQL(raw);
assert(!cleaned.includes("BEGIN TRANSACTION"), "BEGIN removed");
assert(!cleaned.includes("COMMIT"), "COMMIT removed");
assert(!cleaned.includes("_cf_KV"), "_cf_KV table removed");
assert(cleaned.includes("CREATE TABLE foo"), "Other statements preserved");

console.log("converter.cleanSQL tests passed");
