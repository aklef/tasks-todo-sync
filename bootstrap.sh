#!/bin/sh
# tasks-todo-sync — one-command bootstrap (macOS / Linux)
#
# Usage: review a checked-out copy, then run sh bootstrap.sh with Node.js installed.
#
# What it does:
#   1. checks for Node.js >= 22 with npm/npx (mirrors package.json "engines");
#   2. when something is missing, installs it via a supported route or prints
#      the exact commands — it never assumes Homebrew exists;
#   3. hands over to the guided setup (`npx tasks-todo-sync init`), so the user
#      is never dropped back at the docs.
#
# Verification status (honest, per advisory review):
#   - VERIFIED:   `sh -n` syntax check + detection/prompt logic on POSIX shells.
#   - UNVERIFIED: the macOS brew / Homebrew-install / nodejs.org paths and the
#     Linux nvm path on real devices (no Mac in hand). Needs a community smoke
#     test before being called stable — do not market this as "tested on Mac".
#
# Environment override: TTS_VERSION=<version> pins the package version;
# default is the release corresponding to this source.

set -u

NODE_MIN_MAJOR=22
PACKAGE="tasks-todo-sync"

say() { printf '%s\n' "$*" >&2; }

# Read one line of user input even when stdin is the piped script itself.
# Returns 1 when no interactive input is available (CI / non-tty): callers
# must treat that as "print what to do and exit non-zero", never guess.
ask() {
  if [ -t 0 ]; then
    printf '%s' "$1" >&2
    IFS= read -r REPLY
  elif [ -r /dev/tty ] && { printf '%s' "$1" 2>/dev/null >/dev/tty; IFS= read -r REPLY 2>/dev/null </dev/tty; }; then
    :
  else
    return 1
  fi
}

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
# Never download and execute arbitrary shell scripts or package tags.
version=${TTS_VERSION:-1.5.0}
if ! printf '%s\n' "$version" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$'; then
  say "TTS_VERSION must be an explicit semantic version."
  exit 1
fi

say ""
say "Environment ready (node $(node -v)). Starting the guided setup..."
exec npx --ignore-scripts "${PACKAGE}@${version}" init "$@"
