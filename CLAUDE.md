# CLAUDE.md

## Project

This repo implements a TypeScript/Node PR review pipeline with no external framework dependencies. The entry point is `runReview()` in `src/review.ts`, which orchestrates a three-stage process: diff parsing, LLM-powered analysis, and findings formatting. Diff parsing lives in `src/diff-parser.ts`, findings structure and formatting in `src/findings.ts`, and all LLM prompt templates in `prompts/`. Exported public types (e.g. `ReviewFinding`, `FindingSeverity`, `ReviewRequest`, `ReviewResult`) all live in `src/review.ts`. The pipeline calls the Anthropic API via the `ANTHROPIC_API_KEY` environment variable — no keys are ever hardcoded.

## Commands

```
npm run build       # Compile TypeScript
npm run lint        # ESLint
npm run test        # Jest
./commands/review.sh examples/example-review-request.json  # Run example review
```

## Architecture

The pipeline has three stages:

1. **Parse** — `parseDiff()` in `src/diff-parser.ts` takes a raw unified diff string and returns a structured representation of changed files, hunks, and lines. It is a pure function: no async, no LLM calls, no side effects.
2. **Analyze** — `runReview()` in `src/review.ts` feeds the parsed diff along with the review request metadata into the Anthropic API using the prompt templates in `prompts/`. This is where the LLM produces candidate findings.
3. **Format** — `src/findings.ts` validates and formats each raw LLM finding into a `ReviewFinding`. Every finding must carry `severity`, `file`, `line`, `title`, `description`, and `rationale`; `suggestedPatch` is optional.

`runReview()` in `src/review.ts` is the single public entry point for the pipeline. Prompts in `prompts/` are the primary lever for tuning review quality — edit them before reaching for TypeScript changes.

## Adding a finding type

1. Add the new value to the `FindingSeverity` enum in `src/findings.ts`.
2. Add a description of when to emit the new severity to `prompts/review-system.md`.
3. Add a representative example to `examples/example-findings.json`.

## Conventions

- **Never add a finding without a severity.** All `ReviewFinding` objects must have a `severity` field populated from `FindingSeverity`.
- **Prompts are versioned assets — edit with care, treat like code.** Changes to files under `prompts/` can silently change the shape of LLM output and break downstream parsing.
- **All exported types go in `src/review.ts`** (the public API). Do not scatter type definitions across implementation files.
- **Keep `parseDiff()` pure.** No side effects, no async, no LLM calls inside `src/diff-parser.ts`.

## Agent notes

- When asked to improve review quality, edit `prompts/` first before touching `src/`.
- When running tests, verify that `examples/example-review-request.json` still produces a sensible output structure (correct keys, valid severities, non-empty findings).
- Never hardcode API keys — always read from the `ANTHROPIC_API_KEY` environment variable.
- If you change the JSON shape expected from the LLM in `prompts/`, update the corresponding TypeScript types in `src/review.ts` to match before committing.
