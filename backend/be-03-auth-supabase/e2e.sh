#!/usr/bin/env bash
# The assignment's curl checkpoints (Stages 1-4) as one script.
# Start the server first, then:  bash e2e.sh
set -euo pipefail
BASE=${BASE:-http://localhost:8000}
EMAIL=${EMAIL:-"intern.$(date +%s)@example.com"}
PASS=${PASS:-password123}
JSON=(-H "Content-Type: application/json")

code() { curl -s -o /tmp/e2e_body -w '%{http_code}' "$@"; }
check() {
  if [ "$3" = "$2" ]; then echo "PASS  $1 -> $3"; else
    echo "FAIL  $1 -> got $3, expected $2: $(cat /tmp/e2e_body)"; exit 1; fi
}

check "signup (new user)"            201 "$(code -X POST "$BASE/auth/signup" "${JSON[@]}" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")"
check "signup without password"      400 "$(code -X POST "$BASE/auth/signup" "${JSON[@]}" -d "{\"email\":\"$EMAIL\"}")"
check "login with wrong password"    401 "$(code -X POST "$BASE/auth/login" "${JSON[@]}" -d "{\"email\":\"$EMAIL\",\"password\":\"wrong-$PASS\"}")"
check "login"                        200 "$(code -X POST "$BASE/auth/login" "${JSON[@]}" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")"
TOKEN=$(python3 -c "import json; print(json.load(open('/tmp/e2e_body'))['access_token'])")
echo "      got an access_token (${#TOKEN} characters)"
BAD="${TOKEN%?}x"  # same token with its last character changed

check "public info, no token"        200 "$(code "$BASE/public/info")"
check "profile, no token"            401 "$(code "$BASE/protected/profile")"
check "profile, valid token"         200 "$(code "$BASE/protected/profile" -H "Authorization: Bearer $TOKEN")"
echo "      $(cat /tmp/e2e_body)"
check "profile, tampered token"      401 "$(code "$BASE/protected/profile" -H "Authorization: Bearer $BAD")"
check "dashboard, valid token"       200 "$(code "$BASE/protected/dashboard" -H "Authorization: Bearer $TOKEN")"
check "dashboard, tampered token"    401 "$(code "$BASE/protected/dashboard" -H "Authorization: Bearer $BAD")"
check "logout"                       204 "$(code -X POST "$BASE/auth/logout" -H "Authorization: Bearer $TOKEN")"
check "profile after logout"         401 "$(code "$BASE/protected/profile" -H "Authorization: Bearer $TOKEN")"
echo "All checkpoints passed."
