import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
	extractHTML,
	protectHTML,
	exportGame,
	safeRecord,
	gameLibrary,
	POLICY,
} from "./core.mjs";
import { DEMO } from "./demo.mjs";
test("accept complete HTML and fenced HTML, reject prose/truncation/oversized results", () => {
	assert.equal(extractHTML("```html\n<html>ok</html>\n```"), "<html>ok</html>");
	assert.equal(extractHTML(DEMO), DEMO);
	for (const x of [
		null,
		"Here is a game <html>ok</html>",
		"<html>cut",
		"x".repeat(300001),
	])
		assert.throws(() => extractHTML(x));
});
test("policy precedes attacker markup and blocks external resource classes", () => {
	const html = protectHTML(
		'<html><head><script src="https://evil.test/x"></script></head></html>',
	);
	assert.ok(html.indexOf("Content-Security-Policy") < html.indexOf("<html>"));
	for (const part of [
		"connect-src 'none'",
		"frame-src 'none'",
		"object-src 'none'",
		"base-uri 'none'",
		"form-action 'none'",
	])
		assert.ok(POLICY.includes(part));
	assert.ok(!POLICY.includes("https:"));
});
test("export preserves opaque sandbox and safely contains malicious attribute payload", () => {
	const x = exportGame(
		'<html><script>"</iframe><script>alert(1)</script>"</script></html>',
	);
	assert.ok(x.includes('sandbox="allow-scripts"'));
	assert.ok(!x.includes("allow-same-origin"));
	assert.equal((x.match(/<iframe /g) || []).length, 1);
	assert.equal((x.match(/<\/iframe>/g) || []).length, 1);
	assert.ok(x.includes("&lt;/iframe&gt;"));
});
test("saved data uses explicit allowlist", () => {
	const record = safeRecord("idea", DEMO);
	assert.deepEqual(Object.keys(record), ["version", "prompt", "html"]);
	assert.ok(!JSON.stringify(record).includes("sk_"));
});
test("host never passes credentials or messages to the generated frame", async () => {
	const app = await readFile(new URL("./app.mjs", import.meta.url), "utf8");
	assert.ok(!app.includes("postMessage"));
	assert.ok(!app.includes("localStorage.setItem('api"));
	const index = await readFile(
		new URL("./index.html", import.meta.url),
		"utf8",
	);
	assert.ok(index.includes('sandbox="allow-scripts"'));
	assert.ok(index.includes('budget="1" expiry="1" models="text"'));
	assert.ok(index.includes("@0.1.0-alpha.20"));
});

import {
	LEVELS,
	puzzleState,
	movePuzzle,
	puzzleSolved,
	PUZZLE,
} from "./puzzle.mjs";
test("puzzle rejects walls, supports pushing and preserves undo snapshots", () => {
	const first = puzzleState(LEVELS[0]);
	const next = movePuzzle(first, 0, -1);
	assert.equal(puzzleSolved(next), true);
	assert.equal(puzzleSolved(first), false);
	assert.equal(first.moves, 0);
	assert.equal(next.moves, 1);
	assert.equal(next.pushes, 1);
	assert.equal(movePuzzle(first, 1, 1), first);
	let edge = movePuzzle(first, -1, 0);
	edge = movePuzzle(edge, -1, 0);
	assert.equal(movePuzzle(edge, -1, 0), edge);
});
test("all handcrafted gardens are solvable using the actual rules", () => {
	for (const rows of LEVELS) {
		const queue = [puzzleState(rows)],
			seen = new Set();
		let solved = false;
		for (let i = 0; i < queue.length && i < 50000; i++) {
			const state = queue[i];
			if (puzzleSolved(state)) {
				solved = true;
				break;
			}
			for (const [dx, dy] of [
				[1, 0],
				[-1, 0],
				[0, 1],
				[0, -1],
			]) {
				const next = movePuzzle(state, dx, dy);
				const key =
					next.player + ":" + [...next.boxes].sort((a, b) => a - b).join(",");
				if (!seen.has(key)) {
					seen.add(key);
					queue.push(next);
				}
			}
		}
		assert.ok(solved, "Garden must be solvable");
	}
	assert.equal(extractHTML(PUZZLE), PUZZLE);
});
test("library drops malformed games, limits storage and excludes extra fields", () => {
	assert.deepEqual(gameLibrary(null), []);
	const games = gameLibrary([
		{ ...safeRecord("garden", PUZZLE), apiKey: "do-not-save" },
		null,
		{ version: 1, prompt: "broken", html: "incomplete" },
		safeRecord("moon", DEMO),
		safeRecord("extra", DEMO),
	]);
	assert.equal(games.length, 2);
	assert.deepEqual(Object.keys(games[0]), ["version", "prompt", "html"]);
	assert.ok(!JSON.stringify(games).includes("do-not-save"));
});
