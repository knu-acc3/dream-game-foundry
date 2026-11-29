import {
	extractHTML,
	protectHTML,
	exportGame,
	safeRecord,
	gameLibrary,
	SYSTEM,
} from "./core.mjs";
import { DEMO } from "./demo.mjs";
import { PUZZLE } from "./puzzle.mjs";
const $ = (id) => document.getElementById(id),
	connect = document.querySelector("polli-connect");
let current = DEMO,
	controller = null,
	library = [];
function status(message) {
	$("status").textContent = message;
}
function show(html, type) {
	current = html;
	$("game").srcdoc = protectHTML(html);
	$("game-type").textContent = type;
	document
		.querySelectorAll("[data-demo]")
		.forEach((b) =>
			b.setAttribute(
				"aria-pressed",
				String(
					b.dataset.demo ===
						(html === DEMO ? "moonboat" : html === PUZZLE ? "garden" : ""),
				),
			),
		);
}
function renderLibrary() {
	const list = $("library-items");
	list.replaceChildren();
	$("library-empty").hidden = library.length > 0;
	library.forEach((record) => {
		const button = document.createElement("button");
		button.textContent = record.prompt.slice(0, 70) || "Untitled game";
		button.addEventListener("click", () => {
			controller?.abort();
			show(record.html, "SAVED AI GAME");
			$("idea").value = record.prompt;
			$("idea").dispatchEvent(new Event("input"));
			status("Opened a saved game. No request or credits used.");
		});
		list.append(button);
	});
}
function busy(value) {
	$("generate").disabled = value;
	$("cancel").hidden = !value;
	$("loading").hidden = !value;
}
$("idea").addEventListener("input", () => {
	$("count").textContent = `${$("idea").value.length} / 2000`;
});
for (const button of document.querySelectorAll("[data-prompt]"))
	button.addEventListener("click", () => {
		$("idea").value = button.dataset.prompt;
		$("idea").dispatchEvent(new Event("input"));
		$("idea").focus();
	});
$("generate").addEventListener("click", async () => {
	const prompt = $("idea").value.trim();
	if (prompt.length < 10) {
		status(
			"Give your idea at least 10 characters so there is something to build.",
		);
		$("idea").focus();
		return;
	}
	if (!connect.apiKey) {
		status(
			"Connect with Pollinations above, approve a budget, then make your game.",
		);
		return;
	}
	controller = new AbortController();
	const active = controller;
	busy(true);
	status(
		"Generating one game with Pollinations. You can cancel; already processed usage may still be charged.",
	);
	const timeout = setTimeout(() => active.abort("timeout"), 180000);
	try {
		const response = await fetch(
			"https://gen.pollinations.ai/v1/chat/completions",
			{
				method: "POST",
				headers: {
					Authorization: `Bearer ${connect.apiKey}`,
					"Content-Type": "application/json",
				},
				signal: active.signal,
				body: JSON.stringify({
					model: "openai/gpt-5.4-nano",
					messages: [
						{ role: "system", content: SYSTEM },
						{
							role: "user",
							content: `Game idea: ${prompt}\nArt direction: ${$("mood").value}`,
						},
					],
					max_tokens: 14000,
				}),
			},
		);
		if (!response.ok) {
			const messages = {
				401: "Your connection has expired. Disconnect and reconnect with Pollinations.",
				402: "Your Pollinations balance or approved budget is insufficient.",
				429: "The service is busy or rate limited. Wait before trying again.",
			};
			throw new Error(
				messages[response.status] ||
					`Pollinations returned HTTP ${response.status}. No automatic retry was made.`,
			);
		}
		const data = await response.json();
		if (data.choices?.[0]?.finish_reason === "length")
			throw new Error(
				"The game was cut short by the model. Try a smaller idea.",
			);
		active.signal.throwIfAborted();
		const html = extractHTML(data.choices?.[0]?.message?.content);
		show(html, "YOUR AI GAME");
		library = [
			safeRecord(prompt, html),
			...library.filter((record) => record.html !== html),
		].slice(0, 4);
		renderLibrary();
		try {
			localStorage.setItem("dream-arcade-library", JSON.stringify(library));
			localStorage.setItem("dream-arcade-game", JSON.stringify(library[0]));
		} catch {
			/* Storage is optional; play/download still work. */
		}
		status(
			"Your game is ready. Click inside to play. Download it to keep or share this version.",
		);
	} catch (error) {
		status(
			active.signal.aborted
				? "Request cancelled or timed out. Processed usage may still be charged. Your previous game is still available."
				: error.message ||
						"Could not create the game. Your previous game is still available.",
		);
	} finally {
		clearTimeout(timeout);
		controller = null;
		busy(false);
	}
});
$("cancel").addEventListener("click", () => controller?.abort());
connect.addEventListener("change", () => {
	if (!connect.apiKey && controller) controller.abort();
});
$("demo").addEventListener("click", () => {
	if (controller) controller.abort();
	show(DEMO, "HANDCRAFTED DEMO");
	status(
		"Free handcrafted demo. It does not call an AI model or use your balance.",
	);
});
document.querySelectorAll("[data-demo]").forEach((button) =>
	button.addEventListener("click", () => {
		controller?.abort();
		show(button.dataset.demo === "garden" ? PUZZLE : DEMO, "HANDCRAFTED DEMO");
		status("Free handcrafted game. No sign-in, generation or credits needed.");
	}),
);
$("fullscreen").addEventListener("click", async () => {
	try {
		if (document.fullscreenElement) await document.exitFullscreen();
		else await document.querySelector(".frame-wrap").requestFullscreen();
	} catch {
		status(
			"Fullscreen is unavailable here. You can download the game and open it in its own tab.",
		);
	}
});
$("restart").addEventListener("click", () =>
	show(current, $("game-type").textContent),
);
$("download").addEventListener("click", () => {
	const blob = new Blob([exportGame(current)], { type: "text/html" }),
		url = URL.createObjectURL(blob),
		a = document.createElement("a");
	a.href = url;
	a.download = "dream-arcade-game.html";
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 3000);
	status(
		"Downloaded a standalone game file. Send the HTML file to a friend to share it.",
	);
});
show(DEMO, "HANDCRAFTED DEMO");
try {
	library = gameLibrary(
		JSON.parse(localStorage.getItem("dream-arcade-library")),
	);
	if (!library.length)
		library = gameLibrary([
			JSON.parse(localStorage.getItem("dream-arcade-game")),
		]);
	if (library.length) {
		const record = library[0];
		show(record.html, "SAVED AI GAME");
		$("idea").value = record.prompt;
		$("idea").dispatchEvent(new Event("input"));
		status(
			"Restored your last game from this browser. No new request was made.",
		);
	}
} catch {
	/* Ignore malformed or unavailable storage. */
}
renderLibrary();
