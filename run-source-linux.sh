#!/bin/bash
# Agent NERO — Run from source (no build required)
# Usage: ./run-source-linux.sh

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Load API key from environment or .env
if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
fi

echo "[NERO] Starting Agent NERO MCP Server..."
exec npx tsx src/index.ts
