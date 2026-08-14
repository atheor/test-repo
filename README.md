# Automation Suite

Playwright suite for the demo app, and the first consumer of the
[agentic QA platform](https://github.com/atheor/agentic-qa-platform). The platform
clones this repo, generates specs into it, gates them on `typecheck` + a green
dry run, and opens a PR only after a human approves.

## Quick start

```bash
npm install
npx playwright install chromium   # first run only
npm run typecheck                 # must exit 0 — the platform's gate 2
npm test                          # starts the demo app automatically
```

The demo app is started and stopped by Playwright's `webServer` config on
**port 5199**. To run it by hand: `npm run app`.

## Layout

```
app/            demo application under test (self-contained, in-memory state)
src/pages/      page objects: locators + atomic actions, NO assertions
src/flows/      journeys: own page objects, sequence them, return observable state
src/fixtures/   test fixtures — hand flows to specs
src/data/       test accounts and constants
src/support/    helpers (mailbox client for email-dependent journeys)
tests/          specs: flow calls + assertions only
```

## Layer rules

These are enforced twice by the platform — in the generation prompt and by a static
check that rejects a generated script before it is ever written to disk.

1. **Specs never instantiate page objects.** They receive flows from fixtures and
   assert on what those flows return. A `new SomethingPage(...)` under `tests/` is a
   hard rejection.
2. **Flows own page objects.** This is the only layer allowed to construct them.
3. **Page objects hold locators and atomic actions, and never assert.** They also
   never block on an element that may legitimately be absent — read presence with
   `count()` instead, so a missing banner returns `""` rather than timing out.

## Conventions

- Selectors are `data-testid` attributes, read via `getByTestId`.
- The suite always runs `--workers=1`; a shared test account cannot take concurrency.
  The platform serializes dry runs on an `account:default` lease for the same reason.
- Results land in `test-results/results.json`; traces are retained on failure.
- Point the suite at a different environment with `APP_BASE_URL`.
