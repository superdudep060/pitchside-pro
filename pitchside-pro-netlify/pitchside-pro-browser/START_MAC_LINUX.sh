#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js LTS is required: https://nodejs.org/"
  read -r -p "Press Enter to exit..."
  exit 1
fi
if [ ! -d node_modules ]; then npm install; fi
(npm run dev -- --host 127.0.0.1) &
SERVER_PID=$!
trap 'kill $SERVER_PID 2>/dev/null || true' EXIT
sleep 2
if command -v xdg-open >/dev/null 2>&1; then xdg-open http://127.0.0.1:5173; elif command -v open >/dev/null 2>&1; then open http://127.0.0.1:5173; fi
wait "$SERVER_PID"
