# Diff Chunk Analysis — Prompt Template

Use this template when analyzing a single `DiffChunk` for findings.

---

## Template

```
You are reviewing a single file change as part of a larger PR review.

## PR context

**Title:** {{PR_TITLE}}
**Description:**
{{PR_DESCRIPTION}}

## File being analyzed

**Path:** {{FILE_PATH}}
**Operation:** {{OPERATION}} (added | deleted | modified | renamed)
**Change size:** +{{LINES_ADDED}} / -{{LINES_REMOVED}} lines

## Diff

```diff
{{DIFF_CONTENT}}
```

{{#if FULL_FILE_CONTENT}}
## Full file (for context)

```
{{FULL_FILE_CONTENT}}
```
{{/if}}

{{#if TEST_COVERAGE}}
## Test coverage for this file

The following test files appear to cover {{FILE_PATH}}:
{{TEST_COVERAGE}}

{{else}}
## Test coverage for this file

No test files were found that appear to cover {{FILE_PATH}}.
{{/if}}

## Your task

Analyze this file change and produce findings for any issues you observe. Focus on:

1. **Correctness** — Is the logic in the changed code correct? Are there edge cases that are not handled?
2. **Error handling** — Are errors caught, propagated, and surfaced correctly?
3. **Type safety** — In TypeScript, are the types used correctly? Are there unsafe operations?
4. **Test coverage** — Do the changes introduce behavior that is not covered by tests?
5. **Intent alignment** — Does this change do what the PR description says it does?

For each finding, provide:
- `severity`: critical | warning | suggestion | nitpick
- `category`: logic-error | missing-test | intent-mismatch | security | error-handling | type-safety | performance | style | other
- `line`: the 1-based line number in the NEW version of the file, if applicable
- `title`: short imperative title (≤80 chars)
- `rationale`: specific explanation of the issue and why it matters
- `suggestedPatch`: a unified diff snippet if the fix is clear and high-confidence (omit if uncertain)

If you find no issues with this file, return an empty findings array and note why the change looks correct.

Return your response as JSON conforming to the FindingsResponse schema.
```

---

## Notes on using this template

### Variable substitution

| Variable            | Source                                      |
|---------------------|---------------------------------------------|
| `{{PR_TITLE}}`      | `ReviewRequest.prTitle`                     |
| `{{PR_DESCRIPTION}}`| `ReviewRequest.prDescription`               |
| `{{FILE_PATH}}`     | `DiffChunk.path`                            |
| `{{OPERATION}}`     | `DiffChunk.operation`                       |
| `{{LINES_ADDED}}`   | `DiffChunk.linesAdded`                      |
| `{{LINES_REMOVED}}` | `DiffChunk.linesRemoved`                    |
| `{{DIFF_CONTENT}}`  | `summarizeChunkForPrompt(chunk)` output     |
| `{{FULL_FILE_CONTENT}}` | `ReviewRequest.fileContents[chunk.path]` (optional) |
| `{{TEST_COVERAGE}}` | Entries from `ReviewContext.testCoverageMap[chunk.path]` |

### When to include full file content

Include `FULL_FILE_CONTENT` when:
- The changed hunk is small relative to the file (the broader context matters)
- The change is at a call site and you need to see the callee, or vice versa
- The file is short enough that including it does not dominate the context window

Omit it when:
- The file is large and the change is self-contained
- The diff already provides sufficient context lines

### Controlling context lines in the diff

By default, `summarizeChunkForPrompt()` includes 3 context lines around each changed section. For complex logic, consider passing `contextLines: 6` to capture more surrounding code.

### Batching vs. single-chunk analysis

For PRs with many small files, you may batch multiple small chunks into a single prompt rather than issuing one API call per chunk. Keep batches under ~2000 tokens of diff content to maintain analysis quality.
