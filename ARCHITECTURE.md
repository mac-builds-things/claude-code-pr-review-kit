# Architecture

This document describes the review pipeline end-to-end.

---

## Pipeline overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        ReviewRequest                            │
│  prTitle, prDescription, diff (raw), testFiles, refs           │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
                   ┌─────────────────┐
                   │  1. Diff Ingest │
                   │  parseDiff()    │
                   └────────┬────────┘
                            │
                   DiffChunk[] (file, hunk, lines, context)
                            │
                            ▼
                   ┌─────────────────────┐
                   │  2. Context Gather  │
                   │  - PR description   │
                   │  - Test file index  │
                   │  - File change map  │
                   └──────────┬──────────┘
                              │
                              ▼
              ┌───────────────────────────────┐
              │    3. Analysis Phases         │
              │                               │
              │  a) Intent alignment          │
              │     Does the diff match the   │
              │     PR description?           │
              │                               │
              │  b) Per-chunk analysis        │
              │     Claude reasons over each  │
              │     DiffChunk using the       │
              │     diff-analysis.md template │
              │                               │
              │  c) Test coverage audit       │
              │     Changed files vs. test    │
              │     file index → gaps flagged │
              │                               │
              │  d) Cross-chunk reasoning     │
              │     Patterns across files,    │
              │     missing error handling,   │
              │     inconsistent approaches   │
              └───────────────┬───────────────┘
                              │
                   ReviewFinding[]
                              │
                              ▼
                   ┌─────────────────────┐
                   │  4. Findings Output │
                   │  formatFindings()   │
                   │  - JSON             │
                   │  - Markdown         │
                   │  - GitHub annotations│
                   └──────────┬──────────┘
                              │
                              ▼
                   ┌─────────────────────────┐
                   │  5. Patch Generation    │
                   │  (optional)             │
                   │  For critical/warning   │
                   │  findings, Claude can   │
                   │  emit a suggested patch │
                   └─────────────────────────┘
```

---

## Stage details

### 1. Diff ingestion

`parseDiff(rawDiff: string): DiffChunk[]`

The raw unified diff is parsed into structured `DiffChunk` objects. Each chunk captures:

- The file path (old and new)
- The operation type: `added | deleted | modified | renamed`
- Individual hunks with line-level data (added, removed, context)
- A summary of net additions and deletions

This structured representation lets the analysis phase reason about specific locations rather than treating the diff as opaque text.

### 2. Context gathering

Before analysis begins, the orchestrator builds a `ReviewContext` object that includes:

- The parsed PR description (intent, stated motivation, linked issues)
- An index of test files mapped to the source files they appear to cover (by naming convention and import analysis)
- A map of which source files were changed and how significantly

### 3. Analysis phases

The analysis runs in four sub-phases:

**a) Intent alignment** — A high-level pass asking: does the diff do what the PR description says it does? Flags scope creep, missing pieces, or changes that contradict the stated intent.

**b) Per-chunk analysis** — Each `DiffChunk` is analyzed individually using the `prompts/diff-analysis.md` template. This is where bugs, missing error handling, type safety issues, and logic errors are caught.

**c) Test coverage audit** — Changed source files are checked against the test file index. Files with no corresponding test coverage get a `warning` or `suggestion` finding depending on the nature of the change.

**d) Cross-chunk reasoning** — A final pass over all chunks together, looking for patterns that only emerge at the file-set level: inconsistent error handling strategies, repeated anti-patterns, missing abstractions.

### 4. Findings output

Findings are collected into a `ReviewResult` and passed to `formatFindings()`, which can emit:

- **JSON**: structured findings suitable for API responses or further processing
- **Markdown**: GitHub PR comment-ready text with collapsible sections
- **GitHub annotations**: SARIF-compatible format for inline PR annotations

Findings are sorted: `critical` → `warning` → `suggestion` → `nitpick`.

### 5. Patch generation (optional)

For `critical` and `warning` findings where a fix is clear, the agent can emit a `suggestedPatch` field on the finding — a unified diff snippet that, if applied, resolves the issue. This is deliberately opt-in because patch quality is variable and you don't want to confuse the reviewer with speculative fixes.

---

## Key design decisions

**Why parse the diff?** Raw diffs fed into a context window produce worse analysis than structured chunk objects. The model reasons better when it has explicit file, line, and operation metadata rather than parsing the diff notation itself mid-reasoning.

**Why per-chunk + cross-chunk?** Per-chunk analysis is thorough but misses patterns. Cross-chunk analysis catches things like "you added rate limiting to 3 of 4 endpoints but not the fourth" that only appear at the aggregate level.

**Why structured findings?** Free-form review commentary is hard to act on. Structured findings with severity, location, and rationale are easier to triage, easier to filter in CI, and easier to track over time.

**Why optional patches?** Patch generation is high-value when it works and actively harmful when it's wrong. Making it optional with a clear confidence signal lets teams tune the behavior for their risk tolerance.
