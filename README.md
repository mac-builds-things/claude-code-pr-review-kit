# claude-code-pr-review-kit
Structured, multi-phase PR review pipeline for Claude Code. Typed diffs, test-gap detection, severity-graded findings.

## Quick start

```bash
npm install && npm run build
./commands/review.sh examples/example-review-request.json
```

Requires `ANTHROPIC_API_KEY` in your environment.

## How it works

- **Parse** — raw unified diff → typed `DiffChunk[]` via `parseDiff()`
- **Cross-reference** — changed source files matched against test files; missing coverage becomes a finding
- **Analyze** — Claude reviews each chunk against the PR description, looking for divergence, broken invariants, and security-adjacent patterns
- **Output** — findings sorted by severity, formatted as JSON or markdown; pipe to GitHub annotations, Slack, or stdout

## Programmatic usage

```typescript
import { runReview } from "./src/review";

const result = await runReview({
  prTitle: "Add user rate limiting middleware",
  prDescription: "Adds per-user rate limiting to all authenticated API routes...",
  diff: rawDiffString,
  testFiles: ["src/__tests__/middleware.test.ts"],
  baseRef: "main",
  headRef: "feature/rate-limiting",
});

console.log(result.findings);
```

### CLI

```bash
./commands/review.sh <path-to-review-request.json>
```

Request schema: see `examples/example-review-request.json`.

## Finding severities

| Severity     | Meaning |
|--------------|---------|
| `critical`   | Likely bug, security issue, or broken invariant — must fix before merge |
| `warning`    | Significant concern; address or explicitly acknowledge |
| `suggestion` | Improvement worth making, not blocking |
| `nitpick`    | Style, naming, minor clarity — take it or leave it |

## Project layout

```
claude-code-pr-review-kit/
├── src/
│   ├── review.ts          # Core runReview() orchestrator + types
│   ├── diff-parser.ts     # parseDiff() → DiffChunk[]
│   └── findings.ts        # formatFindings() + FindingSeverity enum
├── prompts/
│   ├── review-system.md   # System prompt for the review agent
│   └── diff-analysis.md   # Per-chunk analysis prompt template
├── examples/
│   ├── example-review-request.json
│   └── example-findings.json
├── commands/
│   └── review.sh          # CLI entry point
├── ARCHITECTURE.md
├── package.json
└── tsconfig.json
```

## Design notes

The pipeline is intentionally composable — each stage (diff fetcher, LLM client, output formatter) is a separate module you can swap. The system and analysis prompts are tuned to minimize sycophantic non-answers and produce findings with specific locations, rationale, and optional patch suggestions.

## Status

Scaffold / WIP. Types, prompt templates, and pipeline architecture are defined; `runReview()` and the diff parser are stubs pending a real LLM client. Starting point for teams building rigorous AI-assisted PR review — not a drop-in solution.

## License

MIT
