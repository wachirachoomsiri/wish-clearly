#!/usr/bin/env bash
# Builds a throwaway git repo from tests/fixtures/uniz-panel with a realistic history.
# Usage: bash tests/fixtures/make-uniz-panel.sh /tmp/uniz-panel
set -euo pipefail
src="$(cd "$(dirname "$0")/uniz-panel" && pwd)"; dst="$1"
rm -rf "$dst"; mkdir -p "$dst"; cp -r "$src/." "$dst/"; cd "$dst"
g() { git -c user.name=fixture -c user.email=fixture@example.com "$@"; }
git init -q -b main
g commit -q --allow-empty -m "chore: init"
git add README.md CLAUDE.md apps/api/prisma; g commit -q -m "feat: server model and plans"
git add docs; g commit -q -m "docs: idle sleep design (approved)"
git add apps/api/src/jobs apps/api/src/games/minecraft apps/api/src/servers
g commit -q -m "feat(idle-sleep): sleep idle Minecraft servers after 20 min (spec 2026-11-02)"
git add apps/api/src/games/palworld; g commit -q -m "fix(palworld): player count via /v1/api/metrics, no 60s lag (#42)"
git log --oneline
