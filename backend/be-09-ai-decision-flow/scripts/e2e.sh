#!/usr/bin/env bash
# Runs the example workflow end to end through Inngest on three inputs and checks
# where each one ends up. Needs `npm run start` (or dev) and `npm run inngest` running.
set -euo pipefail
BASE=${BASE:-http://localhost:3000}
GRAPH=$(node -e "import('./lib/workflow.ts').catch(()=>null)" 2>/dev/null || true)
GRAPH=$(npx --yes tsx -e "import {exampleGraph} from './lib/workflow'; console.log(JSON.stringify(exampleGraph))")

run_case() {
  local input="$1" expected="$2"
  local body; body=$(node -e 'console.log(JSON.stringify({graph: JSON.parse(process.argv[1]), input: process.argv[2]}))' "$GRAPH" "$input")
  local id; id=$(curl -s -X POST "$BASE/api/runs" -H 'content-type: application/json' -d "$body" | node -pe 'JSON.parse(require("fs").readFileSync(0)).runId')
  local run status
  for _ in $(seq 1 90); do
    run=$(curl -s "$BASE/api/runs/$id"); status=$(node -pe 'JSON.parse(process.argv[1]).status' "$run")
    [ "$status" = done ] || [ "$status" = failed ] && break; sleep 1
  done
  node -e '
    const r = JSON.parse(process.argv[1]);
    console.log(`\nINPUT: ${r.input}`);
    for (const s of r.steps) console.log(`  ${s.nodeId.padEnd(11)} → ${s.answer}  (${s.ms} ms, ${s.model})`);
    console.log(`  OUTCOME: ${r.outcomeLabel ?? r.status}  [expected: ${process.argv[2]}]`);
    if (r.error) console.log(`  ERROR: ${r.error}\n  LOG:\n    ${r.log.join("\n    ")}`);
    if (r.outcomeLabel !== process.argv[2]) { console.log("  FAIL"); process.exit(1); } else console.log("  PASS");
  ' "$run" "$expected"
}

run_case "Hi, our checkout has been down for an hour and customers can't pay. Please help!" "Escalate to on-call support"
run_case "Small issue: the export button shows an error when I pick CSV. No rush." "Support ticket queue"
run_case "Hello! Could you send me pricing for 20 seats and book a demo next week?" "Sales team"
run_case "Loved your talk at the conference last month, thanks for sharing the slides." "General inbox"
echo -e "\nAll 4 workflow runs ended at the expected outcome."
