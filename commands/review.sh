#!/usr/bin/env bash
# commands/review.sh
#
# CLI entry point for the PR review pipeline.
#
# Usage:
#   ./commands/review.sh <path-to-review-request.json>
#   ./commands/review.sh <path-to-review-request.json> --format markdown
#   ./commands/review.sh <path-to-review-request.json> --min-severity warning
#
# Environment variables:
#   ANTHROPIC_API_KEY   Required. Your Anthropic API key.
#   REVIEW_MODEL        Optional. Model to use (default: claude-opus-4-5).
#   REVIEW_MAX_TOKENS   Optional. Max tokens for analysis (default: 4096).

set -euo pipefail

# ---------------------------------------------------------------------------
# Argument parsing
# ---------------------------------------------------------------------------

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <review-request.json> [options]" >&2
  echo "" >&2
  echo "Options:" >&2
  echo "  --format <json|markdown|github-annotations>  Output format (default: json)" >&2
  echo "  --min-severity <critical|warning|suggestion|nitpick>  Minimum severity to include (default: nitpick)" >&2
  echo "  --no-patches  Omit suggested patches from output" >&2
  echo "  --out <file>  Write output to file instead of stdout" >&2
  exit 1
fi

REQUEST_FILE="$1"
shift

FORMAT="json"
MIN_SEVERITY="nitpick"
INCLUDE_PATCHES="true"
OUT_FILE=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --format)
      FORMAT="$2"
      shift 2
      ;;
    --min-severity)
      MIN_SEVERITY="$2"
      shift 2
      ;;
    --no-patches)
      INCLUDE_PATCHES="false"
      shift
      ;;
    --out)
      OUT_FILE="$2"
      shift 2
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

# ---------------------------------------------------------------------------
# Validation
# ---------------------------------------------------------------------------

if [[ ! -f "$REQUEST_FILE" ]]; then
  echo "Error: Review request file not found: $REQUEST_FILE" >&2
  exit 1
fi

if [[ -z "${ANTHROPIC_API_KEY:-}" ]]; then
  echo "Error: ANTHROPIC_API_KEY environment variable is not set." >&2
  echo "Get an API key at https://console.anthropic.com/" >&2
  exit 1
fi

# Validate JSON
if ! node -e "JSON.parse(require('fs').readFileSync('$REQUEST_FILE', 'utf8'))" 2>/dev/null; then
  echo "Error: $REQUEST_FILE is not valid JSON." >&2
  exit 1
fi

# ---------------------------------------------------------------------------
# Build check
# ---------------------------------------------------------------------------

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

if [[ ! -d "$REPO_ROOT/dist" ]]; then
  echo "No build found. Running npm run build..." >&2
  (cd "$REPO_ROOT" && npm run build)
fi

# ---------------------------------------------------------------------------
# Run review
# ---------------------------------------------------------------------------

echo "Running PR review..." >&2
echo "  Request: $REQUEST_FILE" >&2
echo "  Format:  $FORMAT" >&2
echo "  Model:   ${REVIEW_MODEL:-claude-opus-4-5}" >&2

RESULT=$(node "$REPO_ROOT/dist/cli.js" \
  --request "$REQUEST_FILE" \
  --format "$FORMAT" \
  --min-severity "$MIN_SEVERITY" \
  --include-patches "$INCLUDE_PATCHES" \
  ${REVIEW_MODEL:+--model "$REVIEW_MODEL"} \
  ${REVIEW_MAX_TOKENS:+--max-tokens "$REVIEW_MAX_TOKENS"}
)

# ---------------------------------------------------------------------------
# Output
# ---------------------------------------------------------------------------

if [[ -n "$OUT_FILE" ]]; then
  echo "$RESULT" > "$OUT_FILE"
  echo "Review written to $OUT_FILE" >&2
else
  echo "$RESULT"
fi
