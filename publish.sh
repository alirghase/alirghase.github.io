#!/usr/bin/env bash
# Publish the reviewed portfolio in content/ and explicitly publishable professional writing.
# --dry-run builds without pushing. --public-only refreshes the configured writing export.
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

# Per-machine export paths and the private-word filter stay outside Git.
[ -s .blocklist ] || { echo "STOP: .blocklist is missing." >&2; exit 1; }
BLOCKED="$(tr -d '\n' < .blocklist)"
PUB=""; [ -s .public ] && PUB="$(head -n1 .public)"
PUB="${PUB/#\~/$HOME}"
[ -z "$PUBLIC_ONLY" ] || [ -n "$PUB" ] || { echo "STOP: --public-only needs .public (the public folder's path)." >&2; exit 1; }

# Start from what's live, so the push isn't refused when the site changed elsewhere. keep reviewed edits in content/ intact.
if [ -z "$DRY" ]; then
  git fetch -q origin main
  git merge -q --ff-only origin/main || { echo "STOP: this folder has commits that aren't on GitHub. Push or sort them out first." >&2; exit 1; }
fi

mkdir -p content
# Keep the previously selected professional writing export reproducible.
if [ -z "$PUB" ] && grep -q '\.md"' content/.public.json 2>/dev/null; then
  echo "STOP: the site has notes from the Career Vault's public folder, but .public (that folder's path) is missing." >&2; exit 1
fi
IMAGES=()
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
node prepare.mjs ${IMAGES[@]+"${IMAGES[@]}"}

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

exit 0
}
