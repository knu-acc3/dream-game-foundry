# Dream Arcade

Describe the game you dream of, play the result, and download a self-contained HTML file to share. A static, browser-only app for Pollinations quest [#20021](https://github.com/pollinations/pollinations/issues/20021).

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

## Try it

Open the deployed app, play the **free handcrafted Moonboat demo**, or connect with Pollinations and describe your own game. Connect opens the official Pollinations consent screen. The suggested budget is **$1 for one day**, limited to text models; you review and approve it. Each Make my game click sends one generation request, charged to your own balance. There are no automatic paid retries. Cancelling stops the local request but cannot refund already processed usage.

The app uses `openai/gpt-5.4-nano` through `https://gen.pollinations.ai/v1/chat/completions`. No developer key, backend, database, or build step is required. The official `@pollinations/ui` connect component is pinned to `0.1.0-alpha.20`. See [Pollinations Pay](https://github.com/pollinations/pollinations/blob/main/BRING_YOUR_OWN_POLLEN.md).

## Run locally

Python 3 and a modern browser:

```sh
python3 -m http.server 8080
# Open http://localhost:8080
```

For GitHub Pages, publish this repository's root from `main`. The Connect integration works without a publishable App Key; the consent screen identifies the redirect hostname. No paid request is made when the page loads or the demo runs.

## Play and share

Click inside the game for keyboard focus. Moonboat supports arrow keys/A-D or pointer dragging. Ghost Garden is a second free handcrafted game with three solvable levels, keyboard/touch controls, restart and undo. Fullscreen expands either game. Generated games are prompted to include keyboard, touch, instructions and restart. AI output can contain bugs; a complete HTML response is not a guarantee of game quality. Download & share produces one offline HTML wrapper containing the isolated game. Send that file to a friend; no account is needed to play. The local arcade keeps the last four generated games; reopen a saved version without making another request. The previous single-game save is imported automatically. Only the prompt and HTML are saved by this application. The official Connect component manages its token in sessionStorage.

## Isolation

Generated code runs in an iframe with `sandbox="allow-scripts"`, **without** same-origin, navigation, popup, download or form permissions. The parent never sends keys or account data to that iframe. A prepended CSP blocks network resource loading, fetch/WebSocket, nested frames, workers, forms and external scripts. The downloaded HTML retains the sandbox wrapper and CSP. The iframe does not share the parent's origin or storage. CSP does not universally prohibit a sandboxed frame from navigating itself; treat generated games as untrusted and do not enter sensitive information into them. This is isolation, not a correctness audit of AI code.

The host loads the official Connect component from jsDelivr and optional fonts from Google Fonts. No analytics or telemetry is included. Local generation history is optional; storage failure does not prevent playing or downloading.

## Tests

```sh
node --test test.mjs
```

Tests cover output validation, truncation/size handling, policy ordering, export injection, sandbox preservation and persistence allowlisting. The demo and UI can be checked without network or paid generation. Live OAuth and model generation require user consent and a funded Pollinations balance; they are not claimed as tested by offline checks.

## License

MIT. The Moonboat demo is handcrafted and explicitly labeled. It is not presented as evidence of a paid model generation.
