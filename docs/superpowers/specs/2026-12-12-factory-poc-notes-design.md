# Factory POC notes doc

- Status: draft
- Tracker: #423
- Areas: `docs/` only
- Cost: $unknown · model Sonnet 5.5 · review none · generated 2026-12-12

## Problem

Issue #423 is a throwaway test of the factory loop. It asks for one short docs page listing the stages of the factory pipeline. Nothing else changes: no code, no other docs.

## Flows

### F1: Read the pipeline stages
`reader opens docs/factory-poc-notes.md → sees the five pipeline stages in order, one line each`

Acceptance criteria:
- F1.1: Given the file `docs/factory-poc-notes.md` exists, when a reader opens it, then it lists exactly five stages in this order: request, spec, plan, build, verify.
- F1.2: Given the file, when a reader looks at any stage, then it takes one line and says what happens in that stage.
- F1.3: Given the change merges, when the diff against `main` is read, then the only file added or changed (outside the spec and plan docs) is `docs/factory-poc-notes.md`.

## Approach

Add one Markdown file with a title and a five-item list. Rejected: linking from other docs or `docs/architecture.md` (the issue says nothing else should change).

The factory design doc the issue cites (`docs/superpowers/specs/2026-12-12-factory-design.md`) is not on `main`, so the one-line descriptions are written from the stage names and the repo's SDLC docs, not copied from it.

## Out of scope

- Any code, config or test change.
- Links to the new page from other docs.
- Describing the stages in more than one line each.

## Open questions

- None.

## Release notes

None: docs only, not user-facing.
