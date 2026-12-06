# Trial log

One line per thing that needed a human, failed or was slow: date, phase, item, what happened.

- 2026-12-06 · init · SDLC conventions · no SDLC doc existed; set up by /shipkit init before the Solid UI spec
- 2026-12-06 · build/review · #220 Solid UI palette (Solid 2) · slow: Solid 2's microtask writes broke read-after-write across the app (fixed with syncSignal), bound inputs were rewritten by sibling attributes, and main moved twice (#227, #230), each needing a rebase and a re-run of the full e2e suite
- 2026-12-06 · plan · #213 worktree cards · F3.3 only restored the git worktree; dogfood expected agent resume (`resume_input` / hooks) and treated empty resume as a shipkit failure
- 2026-12-06 · dogfood · #213 / release #228 · Worktree toggle dead on `~/…` paths; PTY inherited NO_COLOR; menu/palette scrollbars stole width; TABSH_DB not passed to shells; hooks pointed at tabsh-browser
- 2026-12-06 · process · #218 · worktree spec/plan docs PR left draft while slices merged and the parent closed
- 2026-12-06 · build/review · #223 chat in AI Elements · slow: the registry has no chat items (composed from message/trace/input-group primitives), and e2e navigation.spec.ts:170 is flaky on main too (URL gains &line=2); the demo took four recordings (open menus stay open after a radio pick)
- 2026-12-06 · build/review · #222 Solid UI dialogs · needed a human: spec conflict (F4.1 says every dialog closes on Esc; F4.3/welcome.spec says Welcome stays on Esc). Also 3 unrelated e2e specs (tab-groups:178, worktree:310, worktree:387) failed in the full local suite on two workers but passed alone
- 2026-12-06 · review · #221 Solid UI menus · slow: `explorer-follow.spec.ts` and `explorer.spec.ts` fail about 1 run in 4 with two workers (a 3 s wait against the 3 s repo poll), on main too; took four rebuilds to rule this slice out. Worth listing as known-flaky in verification.md
