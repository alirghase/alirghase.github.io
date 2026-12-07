#!/usr/bin/env bash
# Publish the website: the vault's site/ folder, plus any note elsewhere in the vault with publish: true
# and a type the site knows (see collect.mjs). Scan for anything private, build, push. Then publish the
# reading library too (its own repository), so one button does both.
set -euo pipefail
cd "$(dirname "$0")"

# When run from Obsidian, the Terminal setup isn't loaded: find Homebrew and node (nvm) ourselves.
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null && [ -s "$HOME/.nvm/nvm.sh" ]; then . "$HOME/.nvm/nvm.sh" >/dev/null; fi

# The source folder (.source) and the private words to block (.blocklist, one regex) live in
# files that aren't committed, so this public script never names them.
[ -s .source ] || { echo "STOP: .source is missing." >&2; exit 1; }
SRC="$(head -n1 .source)"
[ -s .blocklist ] || { echo "STOP: .blocklist is missing." >&2; exit 1; }
BLOCKED="$(tr -d '\n' < .blocklist)"

mkdir -p content
rsync -a --delete --exclude "README (not published).md" --exclude ".DS_Store" "$SRC" content/
# Drafts (and the templates) never leave this Mac: not built, and not committed to the public repo either.
while IFS= read -r f; do rm -f "$f"; done < <(grep -rl --include="*.md" "^draft: true" content/ || true)

# 1. Notes from the rest of the vault: publish: true, not a draft, and a type the site knows.
node collect.mjs "$(dirname "${SRC%/}")"

# 2. Remove %% comments %%, copy the images the notes use from the vault, and stop on links to
#    unpublished notes into plain text.
node prepare.mjs "$(dirname "${SRC%/}")"

# 3. Private strings (text files only; images can't be scanned, so check them by eye)
if grep -rIniE "$BLOCKED" content/; then
  echo "STOP: private text found above. Fix it in the vault, in the note named above." >&2; exit 1
fi

node build.mjs

if [ "${1:-}" = "--dry-run" ]; then
  echo "Dry run: not pushed. What would change on the site:"
  git status --short -uall content | sed 's/^/  /'
  echo "Preview: python3 -m http.server -d public"
else
  git add -A content
  if git diff --cached --quiet; then echo "Site: nothing new to publish."
  else
    git commit -q -m "Publish site"
    git push -q
    echo "Site pushed. Live at https://alirghase.github.io in about a minute."
  fi
fi

# 4. The reading library (alirghase.github.io/library), from its own repository. Its folder is in
#    .library (not committed); without one, the folder next to this one called library is used.
LIB="$( [ -s .library ] && head -n1 .library || echo ../library )"
LIB="${LIB/#\~/$HOME}"
if [ -x "$LIB/publish.sh" ]; then
  echo "Library:"
  (cd "$LIB" && ./publish.sh ${1:+"$1"})
else
  echo "Library: skipped (no publish.sh in $LIB; put the library's folder in .library)."
fi
