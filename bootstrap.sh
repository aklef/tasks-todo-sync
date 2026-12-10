#!/bin/sh
# tasks-todo-sync — one-command bootstrap (macOS / Linux)
#
# Usage: review a checked-out copy, then run sh bootstrap.sh with Node.js installed.
#
# Uses the reviewed local checkout by default. Install Node.js and locked dependencies separately.
# An explicit TTS_VERSION selects a pinned UPSTREAM npm release, not the fork.

set -u

NODE_MIN_MAJOR=22
PACKAGE="tasks-todo-sync"

say() { printf '%s\n' "$*" >&2; }

node_major() {
  command -v node >/dev/null 2>&1 || { echo 0; return; }
  node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0
}

have_npm() {
  command -v npm >/dev/null 2>&1 && command -v npx >/dev/null 2>&1
}

case "$(uname -s)" in
  Darwin) OS=mac ;;
  Linux) OS=linux ;;
  *)
    say "This bootstrap supports macOS and Linux only."
    say "Windows: download the Tasks-ToDo-Sync Setup installer from"
    say "https://github.com/simonchai-tw/tasks-todo-sync/releases — Node.js is bundled."
    exit 1
    ;;
esac

major=$(node_major)
if [ "$major" -lt "$NODE_MIN_MAJOR" ] || ! have_npm; then
  say "Install Node.js >= $NODE_MIN_MAJOR using your trusted OS package manager or https://nodejs.org/."
  exit 1
fi
# Never execute remote shell scripts or floating package tags.
if [ -z "${TTS_VERSION:-}" ]; then
  ROOT=$(CDPATH= cd "$(dirname "$0")" && pwd) || exit 1
  if [ ! -f "$ROOT/bin/tasks-todo-sync.mjs" ] || [ ! -d "$ROOT/node_modules/@google/clasp" ]; then
    say "Use a reviewed checkout and run npm ci --ignore-scripts in that checkout first."
    exit 1
  fi
  exec node "$ROOT/bin/tasks-todo-sync.mjs" init "$@"
fi
version=$TTS_VERSION
if ! printf '%s\n' "$version" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$'; then
  say "TTS_VERSION must be an explicit semantic version."
  exit 1
fi

say ""
say "Explicitly selected UPSTREAM package ${PACKAGE}@${version}; it does not contain fork-only hardening."
exec npx --ignore-scripts "${PACKAGE}@${version}" init "$@"
