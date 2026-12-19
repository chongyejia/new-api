#!/usr/bin/env bash
set -euo pipefail

# Compact Yunxiao pipeline & ACK rollout watcher for aixhub-new-api-prod (5406341).
# Eliminates 10-30 KB raw JSON MCP dumps by printing a concise status summary.
#
# Usage:
#   ./deploy/cyj/watch-release.sh                # summarize latest pipeline run
#   ./deploy/cyj/watch-release.sh <run_id>       # summarize specific run
#   ./deploy/cyj/watch-release.sh --wait [id]    # poll until build completes, then watch ACK rollout
#   ./deploy/cyj/watch-release.sh --file <path>  # summarize a saved Yunxiao MCP JSON file

ORG_ID="${YUNXIAO_ORG_ID:-611a7c8f1bd96aa110f1db41}"
PIPELINE_ID="${YUNXIAO_PIPELINE_ID:-5406341}"
WAIT_MODE=0
INPUT_FILE=""
RUN_ID=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --wait) WAIT_MODE=1; shift ;;
    --file) INPUT_FILE="${2:-}"; shift 2 ;;
    -h|--help)
      sed -n '3,11p' "$0"
      exit 0
      ;;
    *)
      RUN_ID="$1"; shift ;;
  esac
done

summarize_json() {
  python3 - "$1" <<'PY'
import json, sys, urllib.parse

raw = sys.argv[1]
d = json.loads(raw)
pr = d.get("pipelineRun") if isinstance(d.get("pipelineRun"), dict) else d
run_id = pr.get("pipelineRunId") or d.get("pipelineRunId")
status = pr.get("status") or d.get("status") or "UNKNOWN"

commit_info = ""
for src in pr.get("sources") or []:
    data = src.get("data") or {}
    c_raw = data.get("commint") or data.get("commit")
    if isinstance(c_raw, str) and c_raw.startswith("["):
        try:
            commits = json.loads(c_raw)
            if commits:
                cid = (commits[0].get("commitId") or "")[:9]
                msg = urllib.parse.unquote(commits[0].get("commitMsg") or "").splitlines()[0]
                commit_info = f" commit={cid} ({msg[:60]})"
        except Exception:
            pass

print(f"pipeline={pr.get('pipelineId', 5406341)}#{run_id} status={status}{commit_info}")
for stage in pr.get("stages") or []:
    info = stage.get("stageInfo") or {}
    sname = info.get("name") or stage.get("name") or "?"
    for job in info.get("jobs") or []:
        jname = job.get("name") or "?"
        jstatus = job.get("status") or "?"
        jid = job.get("id") or ""
        print(f"  [{sname}] {jname}: {jstatus} (jobId={jid})")
PY
}

fetch_run_json() {
  local rid="$1"
  aliyun devops get-pipeline-run \
    --organization-id "$ORG_ID" \
    --pipeline-id "$PIPELINE_ID" \
    --pipeline-run-id "$rid"
}

resolve_latest_run_id() {
  aliyun devops list-pipeline-runs \
    --organization-id "$ORG_ID" \
    --pipeline-id "$PIPELINE_ID" \
    --max-results 1 | python3 -c '
import json, sys
d = json.load(sys.stdin)
runs = d.get("pipelineRuns") or []
if not runs:
    sys.exit(1)
print(runs[0].get("pipelineRunId"))
'
}

if [[ -n "$INPUT_FILE" ]]; then
  summarize_json "$(cat "$INPUT_FILE")"
  exit 0
fi

if [[ -z "$RUN_ID" ]]; then
  RUN_ID="$(resolve_latest_run_id)"
fi

if [[ "$WAIT_MODE" -eq 0 ]]; then
  summarize_json "$(fetch_run_json "$RUN_ID")"
  exit 0
fi

echo "Watching Yunxiao pipeline ${PIPELINE_ID}#${RUN_ID}..."
while true; do
  if ! JSON_PAYLOAD="$(fetch_run_json "$RUN_ID" 2>/dev/null)"; then
    echo "Transient Yunxiao query error; retrying in 15s..." >&2
    sleep 15
    continue
  fi
  SUMMARY="$(summarize_json "$JSON_PAYLOAD")"
  printf '%s\n' "$SUMMARY"
  STATUS="$(printf '%s\n' "$SUMMARY" | head -n1 | sed -n 's/.*status=\([^ ]*\).*/\1/p')"
  if [[ "$STATUS" == "SUCCESS" ]]; then
    break
  elif [[ "$STATUS" == "FAIL" || "$STATUS" == "CANCELED" ]]; then
    echo "Pipeline ${PIPELINE_ID}#${RUN_ID} ended with status=${STATUS}" >&2
    exit 1
  fi
  if printf '%s\n' "$SUMMARY" | grep -q 'Rolling upgrade.*RUNNING'; then
    echo "Build finished; handing off to kubectl rollout status..."
    kubectl -n one-api rollout status deploy/one-api --timeout=180s
    break
  fi
  sleep 15
done

kubectl -n one-api get pods -l app=one-api -o custom-columns='NAME:.metadata.name,READY:.status.containerStatuses[0].ready,STATUS:.status.phase,RESTARTS:.status.containerStatuses[0].restartCount,IMAGE:.spec.containers[0].image'
