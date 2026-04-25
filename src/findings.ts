/**
 * findings.ts
 *
 * Utilities for working with ReviewFinding arrays: formatting, filtering,
 * sorting, and serializing to various output formats.
 */

import type { ReviewFinding, ReviewResult } from "./review";

// ---------------------------------------------------------------------------
// Severity enum
// ---------------------------------------------------------------------------

export enum FindingSeverity {
  /** Likely bug, security issue, or broken invariant. Must fix before merge. */
  Critical = "critical",

  /**
   * Significant concern that should be addressed or explicitly acknowledged
   * by the author before merging.
   */
  Warning = "warning",

  /**
   * Improvement worth making but not a blocker. Reviewer is comfortable
   * merging with or without this addressed.
   */
  Suggestion = "suggestion",

  /**
   * Style, naming, or minor clarity point. Take it or leave it.
   * Should not appear in CI-blocking contexts.
   */
  Nitpick = "nitpick",
}

// ---------------------------------------------------------------------------
// Severity ordering
// ---------------------------------------------------------------------------

const SEVERITY_ORDER: Record<FindingSeverity, number> = {
  [FindingSeverity.Critical]: 0,
  [FindingSeverity.Warning]: 1,
  [FindingSeverity.Suggestion]: 2,
  [FindingSeverity.Nitpick]: 3,
};

export function compareSeverity(a: FindingSeverity, b: FindingSeverity): number {
  return SEVERITY_ORDER[a] - SEVERITY_ORDER[b];
}

// ---------------------------------------------------------------------------
// Filtering
// ---------------------------------------------------------------------------

/** Return only findings at or above the given minimum severity. */
export function filterBySeverity(
  findings: ReviewFinding[],
  minimum: FindingSeverity
): ReviewFinding[] {
  const threshold = SEVERITY_ORDER[minimum];
  return findings.filter((f) => SEVERITY_ORDER[f.severity] <= threshold);
}

/** Return findings for a specific file path. */
export function filterByFile(
  findings: ReviewFinding[],
  filePath: string
): ReviewFinding[] {
  return findings.filter((f) => f.filePath === filePath);
}

// ---------------------------------------------------------------------------
// Sorting
// ---------------------------------------------------------------------------

/** Sort findings by severity descending (critical first), then by file path. */
export function sortFindings(findings: ReviewFinding[]): ReviewFinding[] {
  return [...findings].sort((a, b) => {
    const bySeverity = compareSeverity(a.severity, b.severity);
    if (bySeverity !== 0) return bySeverity;
    return a.filePath.localeCompare(b.filePath);
  });
}

// ---------------------------------------------------------------------------
// Output formats
// ---------------------------------------------------------------------------

export type FindingsOutputFormat = "json" | "markdown" | "github-annotations";

export interface FormatOptions {
  format?: FindingsOutputFormat;
  /** Whether to include suggested patches in the output. Defaults to true. */
  includePatches?: boolean;
  /** Minimum severity to include. Defaults to FindingSeverity.Nitpick (all). */
  minimumSeverity?: FindingSeverity;
  /** Whether to include the summary block. Defaults to true. */
  includeSummary?: boolean;
}

/**
 * Format a ReviewResult into a human-readable or machine-readable string.
 *
 * Supports three output formats:
 * - `json`: Structured JSON, suitable for API responses or further processing
 * - `markdown`: GitHub PR comment-ready Markdown with collapsible sections
 * - `github-annotations`: SARIF-lite format for inline PR annotations
 *
 * @param result - The ReviewResult to format
 * @param options - Formatting options
 * @returns Formatted string output
 *
 * @stub This implementation is incomplete. It needs to handle all three formats.
 */
export function formatFindings(
  _result: ReviewResult,
  _options: FormatOptions = {}
): string {
  // TODO: Implement all three output formats.
  throw new Error("formatFindings() is not yet implemented.");
}

/**
 * Produce a one-paragraph plain-text summary of the findings for use
 * in notifications (Slack, email, etc.).
 *
 * @param result - The ReviewResult to summarize
 */
export function summarizeForNotification(result: ReviewResult): string {
  const counts = result.findings.reduce(
    (acc, f) => {
      acc[f.severity] = (acc[f.severity] ?? 0) + 1;
      return acc;
    },
    {} as Record<FindingSeverity, number>
  );

  const parts: string[] = [];
  if (counts[FindingSeverity.Critical]) {
    parts.push(`${counts[FindingSeverity.Critical]} critical`);
  }
  if (counts[FindingSeverity.Warning]) {
    parts.push(`${counts[FindingSeverity.Warning]} warning(s)`);
  }
  if (counts[FindingSeverity.Suggestion]) {
    parts.push(`${counts[FindingSeverity.Suggestion]} suggestion(s)`);
  }
  if (counts[FindingSeverity.Nitpick]) {
    parts.push(`${counts[FindingSeverity.Nitpick]} nitpick(s)`);
  }

  const countStr = parts.length > 0 ? parts.join(", ") : "no findings";
  return `Review complete: ${countStr}. Recommendation: ${result.recommendation}. ${result.summary}`;
}
