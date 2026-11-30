#!/usr/bin/env bash
# CUTTA — one-command deploy to GitHub Pages.
# Usage:  cd <this folder>   then   bash deploy.sh
# First run creates the repo + turns on Pages. Every next run just pushes the update.
set -e
cd "$(dirname "$0")"
REPO="${CUTTA_REPO:-cutta}"

command -v git >/dev/null || { echo "✗ git missing — run: xcode-select --install"; exit 1; }
if ! command -v gh >/dev/null; then
  if command -v brew >/dev/null; then echo "→ Installing GitHub CLI…"; brew install gh; else echo "✗ Install GitHub CLI first: https://cli.github.com  (or Homebrew: brew install gh)"; exit 1; fi
fi
gh auth status >/dev/null 2>&1 || { echo "→ Sign in to GitHub (eFly-audio) in the browser window…"; gh auth login --web -h github.com -p https; }
GH_USER="$(gh api user -q .login)"
OWNER_LC="$(echo "$GH_USER" | tr '[:upper:]' '[:lower:]')"

# new cache version so phones pick up the update
STAMP="$(date +%Y%m%d%H%M%S)"
perl -pi -e "s/const CACHE = 'cutta-[^']*'/const CACHE = 'cutta-$STAMP'/" sw.js

if [ ! -d .git ]; then git init -q; git checkout -q -b main 2>/dev/null || git branch -M main; fi
git config user.name >/dev/null || git config user.name "$GH_USER"
git config user.email >/dev/null || git config user.email "$GH_USER@users.noreply.github.com"
git add -A
git commit -qm "CUTTA deploy $STAMP" || true

if gh repo view "$GH_USER/$REPO" >/dev/null 2>&1; then
  git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$GH_USER/$REPO.git"
  git push -q -u origin main
else
  echo "→ Creating github.com/$GH_USER/$REPO (public — needed for free Pages; your data never leaves the phone)"
  gh repo create "$GH_USER/$REPO" --public --source . --remote origin --push >/dev/null
fi

gh api -X POST "repos/$GH_USER/$REPO/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null 2>&1 || true

URL="https://$OWNER_LC.github.io/$REPO/"
echo ""
echo "✓ Deployed. Live in ~1 minute:"
echo "  $URL"
echo ""
echo "On the iPhone: open it in Safari → Share → Add to Home Screen."
