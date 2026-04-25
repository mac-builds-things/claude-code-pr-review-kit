/**
 * review.ts
 *
 * Core orchestrator for the PR review pipeline. Defines the public types
 * and the top-level runReview() entry point.
 */

import type { DiffChunk } from "./diff-parser";
import type { FindingSeverity } from "./findings";

// ---------------------------------------------------------------------------
// Input types
// ---------------------------------------------------------------------------

export interface ReviewRequest {
  /** The PR title as shown in the VCS UI. */
  prTitle: string;

  /** Full PR description / body text. May include markdown. */
  prDescription: string;

  /** Raw unified diff string (output of `git diff base...head`). */
  diff: string;

  /**
   * Paths to test files that are relevant to this PR, either changed
   * directly or covering files that were changed.
   */
  testFiles: string[];

  /** Base ref (branch or SHA) the PR is merging into. */
  baseRef: string;

  /** Head ref (branch or SHA) being reviewed. */
  headRef: string;

  /** Optional: full content of changed source files, keyed by path. */
  fileContents?: Record<string, string>;

  /** Optional: full content of test files, keyed by path. */
  testFileContents?: Record<string, string>;

  /** Optional: reviewer persona / focus areas to emphasize. */
  reviewFocus?: ReviewFocus[];
}

export type ReviewFocus =
  | "security"
  | "performance"
  | "correctness"
  | "test-coverage"
  | "api-design"
  | "error-handling"
  | "types";

// ---------------------------------------------------------------------------
// Finding types
// ---------------------------------------------------------------------------

export interface ReviewFinding {
  /** Unique identifier for this finding within the review. */
  id: string;

  /** How serious this finding is. */
  severity: FindingSeverity;

  /**
   * The category of issue.
   * - `logic-error`: likely incorrect behavior
   * - `missing-test`: untested code path
   * - `intent-mismatch`: diff diverges from stated PR intent
   * - `security`: security-relevant pattern
   * - `error-handling`: missing or incorrect error handling
   * - `type-safety`: TypeScript type issue or unsafe cast
   * - `performance`: potentially expensive operation
   * - `style`: naming, formatting, readability
   * - `other`: anything else
   */
  category:
    | "logic-error"
    | "missing-test"
    | "intent-mismatch"
    | "security"
    | "error-handling"
    | "type-safety"
    | "performance"
    | "style"
    | "other";

  /** Path to the file this finding refers to. */
  filePath: string;

  /** 1-based line number in the new version of the file, if applicable. */
  line?: number;

  /** Human-readable explanation of the issue. */
  rationale: string;

  /**
   * A short, imperative title for the finding (max ~80 chars).
   * e.g. "Missing error handling in rate limiter middleware"
   */
  title: string;

  /**
   * Optional suggested patch as a unified diff snippet.
   * Only populated when the fix is clear and high-confidence.
   */
  suggestedPatch?: string;

  /** The diff chunk this finding is anchored to, if applicable. */
  sourceChunk?: DiffChunk;
}

// ---------------------------------------------------------------------------
// Output types
// ---------------------------------------------------------------------------

export interface ReviewResult {
  /** All findings, sorted by severity (critical first). */
  findings: ReviewFinding[];

  /** High-level summary of the review. */
  summary: string;

  /**
   * Overall recommendation.
   * - `approve`: no blocking issues
   * - `request-changes`: one or more critical or warning findings
   * - `comment`: findings present but non-blocking; reviewer discretion
   */
  recommendation: "approve" | "request-changes" | "comment";

  /** ISO 8601 timestamp of when the review was run. */
  reviewedAt: string;

  /** Metadata about the review run. */
  meta: {
    chunksAnalyzed: number;
    testFilesAudited: number;
    modelUsed: string;
    durationMs: number;
  };
}

// ---------------------------------------------------------------------------
// Internal context (used within the pipeline, not exported as public API)
// ---------------------------------------------------------------------------

export interface ReviewContext {
  request: ReviewRequest;
  chunks: DiffChunk[];
  /** Map of source file path → test file paths that cover it. */
  testCoverageMap: Record<string, string[]>;
  startedAt: number;
}

// ---------------------------------------------------------------------------
// Orchestrator
// ---------------------------------------------------------------------------

/**
 * Run a full PR review for the given request.
 *
 * This is a stub. A real implementation would:
 * 1. Call parseDiff() to get DiffChunk[]
 * 2. Build a ReviewContext with test coverage mapping
 * 3. Run intent-alignment, per-chunk, test-audit, and cross-chunk analysis
 *    phases via Claude (using prompts/review-system.md and prompts/diff-analysis.md)
 * 4. Collect and sort ReviewFinding[]
 * 5. Generate a ReviewResult
 *
 * @param request - The PR review request
 * @returns A promise resolving to a ReviewResult
 */
export async function runReview(_request: ReviewRequest): Promise<ReviewResult> {
  throw new Error(
    "runReview() is not yet implemented. " +
      "Wire up a Claude API client and implement the pipeline stages " +
      "described in ARCHITECTURE.md."
  );
}
