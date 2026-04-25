# claude-code-pr-review-kit

> A structured PR review workflow for Claude Code that reads diffs, surfaces test gaps, and produces actionable findings.

---

## Why this exists

When AI agents do code review, they tend to be shallow — they skim the diff, comment on naming conventions, and miss the things that actually matter: missing tests, broken invariants, subtle logic errors, security-adjacent patterns, or changes that contradict stated intent in the PR description.

This kit gives Claude Code a **repeatable, rigorous review process** modeled after how senior engineers actually approach PR review:

1. Read the PR description and understand stated intent
2. Walk the diff with that intent in mind — look for divergence
3. Identify what *isn't* tested
4. Flag issues at the right severity (not everything is critical)
5. Produce findings that are specific, actionable, and optionally include patch suggestions

The output is structured JSON you can pipe into CI comments, GitHub annotations, Slack summaries, or just read directly.

---

## What makes it interesting

- **Diff-aware**: diffs are parsed into typed `DiffChunk` objects so the agent reasons about specific hunks, not a wall of text
- **Test-aware**: changed source files are cross-referenced against test files; missing coverage is surfaced as a finding
- **Structured findings**: every finding has a severity, location, rationale, and optional suggested patch
- **Prompt-engineered**: the system prompt and analysis templates are designed to minimize hallucination and maximize precision — no "looks good to me" non-answers
- **Composable**: each stage of the pipeline is a separate module; swap in your own diff fetcher, your own output formatter, your own LLM client

---

## Quickstart

```bash
# Install dependencies
npm install

# Build
npm run build

# Run a review against an example request
./commands/review.sh examples/example-review-request.json
```

You'll need an `ANTHROPIC_API_KEY` environment variable set.

---

## Usage

### Programmatic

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

The review request JSON schema is defined in `examples/example-review-request.json`.

---

## Example workflow

```
PR opened
  │
  ▼
Fetch diff from GitHub API (or git diff)
  │
  ▼
Build ReviewRequest (diff + PR description + test files)
  │
  ▼
parseDiff() → DiffChunk[]
  │
  ▼
For each chunk:
  Claude analyzes against prompts/diff-analysis.md
  Cross-references stated PR intent
  Flags test coverage gaps
  │
  ▼
findings aggregated → sorted by severity
  │
  ▼
formatFindings() → markdown or JSON
  │
  ▼
Post to GitHub PR comment / Slack / stdout
```

---

## Finding severities

| Severity     | Meaning |
|--------------|---------|
| `critical`   | Likely bug, security issue, or broken invariant — must fix before merge |
| `warning`    | Significant concern that should be addressed or explicitly acknowledged |
| `suggestion` | Improvement worth making but not blocking |
| `nitpick`    | Style, naming, minor clarity — take it or leave it |

---

## What this demonstrates

- **Claude Code orchestration**: how to structure a multi-phase agentic workflow with Claude as the reasoning core
- **Structured output**: typed findings with locations and rationale — not free-form commentary
- **Diff parsing**: turning raw unified diffs into typed, navigable data structures
- **Prompt engineering for code review**: system prompts that produce precise, non-sycophantic analysis
- **Composable pipeline**: each stage is independently testable and replaceable

---

## Project structure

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

---

## Status

**Scaffold / work in progress.** The types, prompt templates, and pipeline architecture are defined. The `runReview()` orchestrator and diff parser are stubs that need a real LLM client wired up. This is a starting point for teams who want to build rigorous AI-assisted PR review into their workflow — not a drop-in solution.

Contributions welcome. Open an issue if you're building on this and want to discuss the design.

---

## License

MIT
