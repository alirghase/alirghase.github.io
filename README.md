# Professional site

[Visit the site](https://alirghase.github.io/)

My portfolio of software projects, technical write-ups and notes on system design.
This repository contains the publishing tools and site source.

## Publishing workflow

- The pages are written as Obsidian notes. `publish.sh` copies them into `content/`; `collect.mjs` adds notes from
  elsewhere in the vault marked `publish: true` with a type the site knows (the type picks the section);
  `prepare.mjs` copies in the images they use, removes private comments and turns links to unpublished notes
  into plain text; the script scans for anything private, builds the site with
  `build.mjs` and pushes. It then runs the reading library's own publish script.
- Articles from the Career Vault: `collect-public.mjs` reads only the vault's `Writing/Public/Posts/` folder
  (the public folder is named in `.public`, not committed) and publishes only notes with `status: ready` or
  `status: published`, into `/writing/`. The vault's `Workbench/` working log never publishes. After the push,
  `mark-published.mjs` sets the vault notes to `status: published`. `./publish.sh --public-only` publishes just
  this folder on top of what's in `content/`, for when the Personal Vault isn't to hand.
- GitHub Actions builds and deploys to GitHub Pages on every push to `main`.
