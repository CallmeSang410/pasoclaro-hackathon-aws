#!/usr/bin/env bash
# Usage: scripts/test_post_documentos.sh path/to/photo.jpg [session_id]
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
IMG="${1:?Pass the path to a JPEG/PNG photo}"
SESSION="${2:-sesion-prueba}"
API_URL="${API_URL:-$(cat "$HERE/.build/api_url.txt")}"

BODY="$(mktemp)"
trap 'rm -f "$BODY"' EXIT
printf '{"session_id":"%s","imagen_base64":"%s"}' "$SESSION" "$(base64 < "$IMG" | tr -d '\n')" > "$BODY"

curl -sS -X POST "$API_URL/documentos" \
  -H 'Content-Type: application/json' \
  --data-binary "@$BODY" \
  -w '\nHTTP %{http_code} in %{time_total}s\n'
