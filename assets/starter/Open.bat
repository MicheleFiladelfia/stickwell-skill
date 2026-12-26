@echo off
rem Windows: a double click opens the site so that its AI can use your own plan (Claude Code, Antigravity, Codex).
rem It starts local\ai.mjs in this folder. Keep the window open while you study.
pushd "%~dp0"
if not exist local\ai.mjs (
  start "" index.html
  popd
  exit /b
)
where node >nul 2>nul
if errorlevel 1 (
  echo This needs Node, which is free: https://nodejs.org
  echo Until then the site opens without your plan.
  start "" index.html
  pause
  popd
  exit /b
)
node local\ai.mjs
pause
popd
