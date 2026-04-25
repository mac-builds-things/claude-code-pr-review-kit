/**
 * diff-parser.ts
 *
 * Parses raw unified diff strings into structured DiffChunk objects.
 * Isolating diff parsing from analysis keeps the orchestrator clean and
 * makes both sides independently testable.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type FileOperation = "added" | "deleted" | "modified" | "renamed";

export interface DiffLine {
  /** The operation for this line. */
  type: "added" | "removed" | "context";
  /** Line content without the leading +/- character. */
  content: string;
  /** 1-based line number in the old file (undefined for added lines). */
  oldLineNumber?: number;
  /** 1-based line number in the new file (undefined for removed lines). */
  newLineNumber?: number;
}

export interface DiffHunk {
  /** Header of the hunk (e.g. "@@ -10,7 +10,9 @@"). */
  header: string;
  /** Starting line in the old file. */
  oldStart: number;
  /** Number of lines from the old file. */
  oldCount: number;
  /** Starting line in the new file. */
  newStart: number;
  /** Number of lines in the new file. */
  newCount: number;
  /** Optional function/method context extracted from the @@ header. */
  context?: string;
  /** The individual lines within this hunk. */
  lines: DiffLine[];
}

export interface DiffChunk {
  /** Unique identifier for this chunk within a review (e.g. "chunk-0"). */
  id: string;
  /** File path in the old version (null for newly added files). */
  oldPath: string | null;
  /** File path in the new version (null for deleted files). */
  newPath: string | null;
  /** The canonical path to use for display and coverage mapping. */
  path: string;
  /** What happened to the file. */
  operation: FileOperation;
  /** All hunks in this file's diff. */
  hunks: DiffHunk[];
  /** Total lines added across all hunks. */
  linesAdded: number;
  /** Total lines removed across all hunks. */
  linesRemoved: number;
  /** Whether this file appears to be a test file. */
  isTestFile: boolean;
  /** The raw diff text for this file, for reference. */
  rawDiff: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const TEST_FILE_PATTERNS = [
  /\.(test|spec)\.(ts|tsx|js|jsx)$/,
  /__tests__\//,
  /\/tests?\//,
];

function isTestFile(path: string): boolean {
  return TEST_FILE_PATTERNS.some((pattern) => pattern.test(path));
}

/**
 * Parse a hunk header of the form "@@ -oldStart,oldCount +newStart,newCount @@ context"
 */
function parseHunkHeader(header: string): Pick<DiffHunk, "oldStart" | "oldCount" | "newStart" | "newCount" | "context"> {
  const match = header.match(
    /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)?$/
  );
  if (!match) {
    throw new Error(`Could not parse hunk header: ${header}`);
  }
  return {
    oldStart: parseInt(match[1], 10),
    oldCount: match[2] !== undefined ? parseInt(match[2], 10) : 1,
    newStart: parseInt(match[3], 10),
    newCount: match[4] !== undefined ? parseInt(match[4], 10) : 1,
    context: match[5]?.trim() || undefined,
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Parse a raw unified diff string into an array of DiffChunk objects.
 *
 * Each DiffChunk represents one changed file and contains the full
 * structured representation of that file's changes.
 *
 * @param rawDiff - The raw output of `git diff` or similar.
 * @returns An array of DiffChunk objects, one per changed file.
 *
 * @example
 * ```typescript
 * const chunks = parseDiff(rawDiff);
 * for (const chunk of chunks) {
 *   console.log(`${chunk.operation}: ${chunk.path} (+${chunk.linesAdded} -${chunk.linesRemoved})`);
 * }
 * ```
 *
 * @stub This implementation is incomplete. It needs to handle:
 *   - Binary files
 *   - Renamed files (diff --git a/old b/new)
 *   - Mode changes
 *   - Submodule diffs
 *   - Files with no newline at end
 */
export function parseDiff(_rawDiff: string): DiffChunk[] {
  // TODO: Implement full unified diff parser.
  // A production implementation should handle the full git diff format including
  // file headers (diff --git, index, ---/+++ lines) and all hunk formats.
  throw new Error("parseDiff() is not yet implemented.");
}

/**
 * Given a DiffChunk, return a compact text representation suitable for
 * including in an LLM prompt. Strips context lines to reduce token count
 * while preserving the changed lines and their line numbers.
 *
 * @param chunk - The DiffChunk to summarize
 * @param contextLines - How many context lines to retain around changes (default: 3)
 */
export function summarizeChunkForPrompt(chunk: DiffChunk, contextLines = 3): string {
  // TODO: Implement compact chunk summary for prompt injection.
  void chunk;
  void contextLines;
  throw new Error("summarizeChunkForPrompt() is not yet implemented.");
}
