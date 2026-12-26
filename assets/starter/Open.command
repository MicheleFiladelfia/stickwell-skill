#!/bin/sh
# Mac: a double click opens the site so that its AI can use your own plan (Claude Code, Antigravity, Codex).
# It starts local/ai.mjs in this folder. Keep the window open while you study.
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$HOME/.volta/bin:$HOME/.asdf/shims:$HOME/.local/share/mise/shims:$HOME/.fnm/current/bin"
[ -d "/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin" ] && PATH="$PATH:/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin"
if [ -d "$HOME/.nvm/versions/node" ]; then
  NVM_BIN="$(ls -d "$HOME/.nvm/versions/node"/*/bin 2>/dev/null | sort -V | tail -n 1)"
  [ -n "$NVM_BIN" ] && PATH="$NVM_BIN:$PATH"
fi
export PATH
if [ ! -f local/ai.mjs ]; then
  if command -v open >/dev/null 2>&1; then open index.html; elif command -v xdg-open >/dev/null 2>&1; then xdg-open index.html; fi
  exit 0
fi
if ! command -v node >/dev/null 2>&1; then
  echo "This needs Node, which is free: https://nodejs.org"
  echo "Until then the site opens without your plan."
  if command -v open >/dev/null 2>&1; then open index.html; elif command -v xdg-open >/dev/null 2>&1; then xdg-open index.html; fi
  exit 0
fi
exec node local/ai.mjs
