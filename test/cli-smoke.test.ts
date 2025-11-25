import { execFileSync } from "child_process";
import { strict as assert } from "assert";
import { resolve } from "path";

// Run the built CLI with --help and assert it prints usage
const bin = resolve(process.cwd(), "dist/index.js");
try {
	const out = execFileSync(process.execPath, [bin, "--help"], {
		encoding: "utf-8",
	});
	assert(
		out.includes("Usage") || out.includes("cf-seed"),
		"help output present"
	);
	console.log("cli smoke test passed");
} catch (err) {
	console.error("CLI smoke test failed:", err);
	process.exit(1);
}
