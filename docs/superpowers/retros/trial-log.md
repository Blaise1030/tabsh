# Trial log

One line per thing that needed a human, failed or was slow: date, phase, item, what happened.

- 2026-12-06 · init · SDLC conventions · no SDLC doc existed; set up by /shipkit init before the Solid UI spec
- 2026-12-06 · build/review · #220 Solid UI palette (Solid 2) · slow: Solid 2's microtask writes broke read-after-write across the app (fixed with syncSignal), bound inputs were rewritten by sibling attributes, and main moved twice (#227, #230), each needing a rebase and a re-run of the full e2e suite
