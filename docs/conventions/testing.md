# Testing

| Level | Where | Runner |
|---|---|---|
| Web unit | `web/src/**/*.test.ts`, beside the module it tests; only pure modules (see the list in [docs/architecture.md](../architecture.md)) | `node --test` (`npm test`) |
| Rust unit and integration | `#[cfg(test)]` modules in `src/` | `cargo test` |
| End-to-end | `web/e2e/<feature>.spec.ts`, against a real daemon in Chromium | Playwright (`npm run test:e2e`) |

A slice's end-to-end test goes in `web/e2e/`, in the spec for the feature it changes, or a new `<feature>.spec.ts`. Prefer role and name selectors (`getByRole`) over class selectors. Changes to the board, the chat panel or the install path add a test at the level where the behaviour lives ([CONTRIBUTING.md](../../CONTRIBUTING.md#tests)).
