#!/usr/bin/env bash
# After editing prompts/, remind agent to verify the output structure is unchanged.
set -euo pipefail

input=$(cat)
file=$(echo "$input" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('path','') or d.get('file_path','') or '')" 2>/dev/null || echo "")

if echo "$file" | grep -q "prompts/"; then
  echo '{
    "additional_context": "You just edited a prompt file. Before finishing: verify the prompt still requests the required FindingResult JSON shape (severity, file, line, title, description, rationale). If you changed the output format, update the TypeScript types in src/review.ts to match."
  }'
  exit 0
fi

exit 0
