#!/usr/bin/env bash
# Publish the website: the vault's site/ folder, plus any note elsewhere in the vault with publish: true
# and a type the site knows (see collect.mjs), plus the Career Vault's public folder (notes marked
# status: ready, see collect-public.mjs). Scan for anything private, build, push. Then publish the
# reading library too (its own repository), so one button does both.
#   ./publish.sh               everything
#   ./publish.sh --dry-run     build and show what would change, push nothing
#   ./publish.sh --public-only only the Career Vault's public folder, on top of what's already in content/
#                              (for publishing from somewhere that doesn't have the Personal Vault)
set -euo pipefail
# The braces make bash read the whole script before running it, so the git update below can't change it mid-run.
{
cd "$(dirname "$0")"

DRY=; PUBLIC_ONLY=
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=1 ;;
    --public-only) PUBLIC_ONLY=1 ;;
    *) echo "Unknown option: $a" >&2; exit 1 ;;
  esac
done

# When run from Obsidian, the Terminal setup isn't loaded: find Homebrew and node (nvm) ourselves.
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null && [ -s "$HOME/.nvm/nvm.sh" ]; then . "$HOME/.nvm/nvm.sh" >/dev/null; fi

# The source folders (.source, .public) and the private words to block (.blocklist, one regex) live in
# files that aren't committed, so this public script never names them.
[ -s .blocklist ] || { echo "STOP: .blocklist is missing." >&2; exit 1; }
BLOCKED="$(tr -d '\n' < .blocklist)"
PUB=""; [ -s .public ] && PUB="$(head -n1 .public)"
PUB="${PUB/#\~/$HOME}"
[ -z "$PUBLIC_ONLY" ] || [ -n "$PUB" ] || { echo "STOP: --public-only needs .public (the public folder's path)." >&2; exit 1; }

# Start from what's live, so the push isn't refused when the site changed elsewhere. content/ is rebuilt
# from the vault below, so its uncommitted copies are only reset here.
if [ -z "$DRY" ]; then
  git fetch -q origin main
  git checkout -q -- content 2>/dev/null || true
  git merge -q --ff-only origin/main || { echo "STOP: this folder has commits that aren't on GitHub. Push or sort them out first." >&2; exit 1; }
fi

mkdir -p content
# Without the public folder, a full publish would take the workbench off the site: stop instead.
if [ -z "$PUB" ] && grep -q '\.md"' content/.public.json 2>/dev/null; then
  echo "STOP: the site has notes from the Career Vault's public folder, but .public (that folder's path) is missing." >&2; exit 1
fi
IMAGES=()
if [ -z "$PUBLIC_ONLY" ]; then
  [ -s .source ] || { echo "STOP: .source is missing." >&2; exit 1; }
  SRC="$(head -n1 .source)"
  # Notes only: an image goes out only when a published note uses it (prepare.mjs copies those in).
  rsync -a --delete --delete-excluded --prune-empty-dirs --filter 'P .*' --exclude "README (not published).md" \
    --include '*/' --include '*.md' --exclude '*' "$SRC" content/
  # Drafts (and the templates) never leave this Mac: not built, and not committed to the public repo either.
  while IFS= read -r f; do rm -f "$f"; done < <(grep -rl --include="*.md" "^draft: true" content/ || true)

  # 1. Notes from the rest of the vault: publish: true, not a draft, and a type the site knows.
  node collect.mjs "$(dirname "${SRC%/}")"
  IMAGES+=("$(dirname "${SRC%/}")")
fi

# 1a. The garden: one folder of linked notes from another vault (its path is in .garden, not committed).
#     Only notes with publish: true, and only concept notes and maps of them.
if [ -z "$PUBLIC_ONLY" ] && [ -s .garden ]; then
  GARDEN="$(head -n1 .garden)"; GARDEN="${GARDEN/#\~/$HOME}"
  node collect.mjs --garden "$GARDEN"
  IMAGES+=("$GARDEN")
fi

# 1b. The Career Vault's public folder: only notes with status: ready or published.
if [ -n "$PUB" ]; then
  node collect-public.mjs "$PUB"
  IMAGES+=("$PUB")
else
  echo "Public folder: skipped (put the Career Vault's Writing/Public folder in .public)."
fi

# Site images kept outside the vault (e.g. demo screenshots with no personal data in them).
[ -d images ] && IMAGES+=("$PWD/images")

# 2. Remove %% comments %%, copy the images the notes use from the vault, and turn links to
#    unpublished notes into plain text.
node prepare.mjs "${IMAGES[@]}"

# 3. Private strings (text files only; images can't be scanned, so check them by eye)
if grep -rIniE "$BLOCKED" content/; then
  echo "STOP: private text found above. Fix it in the vault, in the note named above." >&2; exit 1
fi
# 3b. Personal details by shape, whatever the words: emails, UK postcodes and phone numbers, Mac and iCloud
#     paths, obsidian:// links. Code blocks are scanned too, on purpose.
PERSONAL='[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}|\b[A-Z]{1,2}[0-9][A-Z0-9]? ?[0-9][ABD-HJLNP-UW-Z]{2}\b|(\+44 ?|\b0)7[0-9]{3} ?[0-9]{3} ?[0-9]{3}\b|/Users/|Mobile Documents|obsidian://'
if grep -rIE "$PERSONAL" content/; then
  echo "STOP: an email, postcode, phone number or private path is above. Fix it in the vault, in the note named above." >&2; exit 1
fi
# Images can't be scanned: list every one going out, so they can be checked by eye.
echo "Images on the site:"
find content -type f \( -iname '*.png' -o -iname '*.jp*g' -o -iname '*.gif' -o -iname '*.svg' -o -iname '*.webp' -o -iname '*.avif' \) | sed 's#^content/#  #' | sort

node build.mjs

if [ -n "$DRY" ]; then
  echo "Dry run: not pushed. What would change on the site:"
  git status --short -uall content | sed 's/^/  /'
  echo "Preview: python3 -m http.server -d public"
else
  git add -A content
  if git diff --cached --quiet; then echo "Site: nothing new to publish."
  else
    git commit -q -m "Publish site"
    git push -q origin HEAD:main
    echo "Site pushed. Live at https://alirghase.github.io in about a minute."
  fi
  # The push worked (or there was nothing new): the vault's ready notes are now live.
  [ -z "$PUB" ] || node mark-published.mjs
fi

[ -z "$PUBLIC_ONLY" ] || exit 0
# 4. The reading library (alirghase.github.io/library), from its own repository. Its folder is in
#    .library (not committed); without one, the folder next to this one called library is used.
LIB="$( [ -s .library ] && head -n1 .library || echo ../library )"
LIB="${LIB/#\~/$HOME}"
if [ -x "$LIB/publish.sh" ]; then
  echo "Library:"
  # The library shows the same menu as the site.
  [ -d "$LIB/data" ] && cp public/nav.json "$LIB/data/nav.json"
  (cd "$LIB" && ./publish.sh ${DRY:+--dry-run})
else
  echo "Library: skipped (no publish.sh in $LIB; put the library's folder in .library)."
fi
exit 0
}
