#!/bin/sh
# Linux: opens the site so that its AI can use your own plan (Claude Code, Antigravity, Codex).
# In a terminal, in this folder:   sh Open.sh
# It starts local/ai.mjs. Keep the terminal open while you study. Many file managers show this file as a text instead of running it.
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/usr/local/bin:/snap/bin:/home/linuxbrew/.linuxbrew/bin:$HOME/.local/bin:$HOME/.volta/bin:$HOME/.asdf/shims:$HOME/.local/share/mise/shims:$HOME/.fnm/current/bin"
if [ -d "$HOME/.nvm/versions/node" ]; then
  NVM_BIN="$(ls -d "$HOME/.nvm/versions/node"/*/bin 2>/dev/null | sort -V | tail -n 1)"
  [ -n "$NVM_BIN" ] && PATH="$NVM_BIN:$PATH"
fi
export PATH
page() {
  if command -v xdg-open >/dev/null 2>&1 && xdg-open index.html >/dev/null 2>&1; then exit 0; fi
  echo "Open this file in your browser: $(pwd)/index.html"
  exit 0
}
[ -f local/ai.mjs ] || page
if ! command -v node >/dev/null 2>&1; then
  echo "This needs Node, which is free: https://nodejs.org"
  echo "Until then the site opens without your plan."
  page
fi
# ai.mjs opens the browser itself, and prints the address in case it cannot
exec node local/ai.mjs
