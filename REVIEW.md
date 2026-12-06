# Review

A review of a PR checks:

1. **Correctness:** the `code-review` skill on the diff; every finding fixed or answered.
2. **Boundaries:** the module layout and one-way dependencies in [docs/architecture.md](docs/architecture.md) hold; new code sits where that doc says.
3. **Security invariants:** the invariants in [docs/architecture.md](docs/architecture.md) are unchanged or strengthened. Changes to `src/web/`, auth or the token, the CSP, file access or process spawning also get the `security-review` skill ([SECURITY.md](SECURITY.md)).
4. **Checks:** everything in [docs/conventions/verification.md](docs/conventions/verification.md) is green.
