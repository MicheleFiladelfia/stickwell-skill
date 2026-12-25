#!/bin/sh
# Mac: a double click opens the site so that its AI can use your own plan (Claude Code, Antigravity, Codex).
# It starts local/ai.mjs in this folder. Keep the window open while you study.
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin"
export PATH
if ! command -v node >/dev/null 2>&1; then
  echo "This needs Node, which is free: https://nodejs.org"
  echo "Until then the site opens without your plan."
  open index.html
  exit 0
fi
exec node local/ai.mjs
