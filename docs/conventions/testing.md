# Testing

| Level | Where | Runner |
|---|---|---|
| Web unit | `web/src/**/*.test.ts`, beside the module it tests; only pure modules (see the list in [docs/architecture.md](../architecture.md)) | `node --test` (`npm test`) |
| Rust unit and integration | `#[cfg(test)]` modules in `src/` | `cargo nextest run` (or `cargo test`) |
| End-to-end | `web/e2e/<feature>.spec.ts`, against a real daemon in Chromium | Playwright (`npm run test:e2e`) |

A slice's end-to-end test goes in `web/e2e/`, in the spec for the feature it changes, or a new `<feature>.spec.ts`. Prefer role and name selectors (`getByRole`) over class selectors. Changes to the board, the chat panel or the install path add a test at the level where the behaviour lives ([CONTRIBUTING.md](../../CONTRIBUTING.md#tests)).

## Solid 2 and Tailwind pitfalls

Each of these cost a slice of the Solid UI kit hours. Check them before you debug from scratch.

| Pitfall | Do this |
|---|---|
| Solid 2 writes signals in a microtask, so reading a signal right after setting it returns the old value | Use `syncSignal` where code reads its own write in the same tick |
| `onCleanup` inside a `ref` callback halts reactivity for the whole tree (dev build only; the e2e fixture fails on it) | Register cleanup in the component body or an effect, never in `ref` |
| `toHaveClass(/word/)` also matches Tailwind variants such as `[&.active]:…` | Use `toContainClass('word')` for marker classes |
| Tailwind misreads an arbitrary variant like `data-[status=needs_input]:…` inside a JS string, and the rule never reaches the CSS | Prefer a plain marker class, and check the built CSS has the rule |
| A computed style read during a transition returns the in-between value | Wait for `element.getAnimations()` to finish before reading it |
