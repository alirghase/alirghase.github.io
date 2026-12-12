# alirghase.github.io

My professional site: the products I've built, write-ups of what I measured, and notes on
system design and technical problems.

- The pages are written as Obsidian notes. `publish.sh` copies them into `content/`; `collect.mjs` adds notes from
  elsewhere in the vault marked `publish: true` with a type the site knows (the type picks the section);
  `prepare.mjs` copies in the images they use, removes private comments and turns links to unpublished notes
  into plain text; the script scans for anything private, builds the site with
  `build.mjs` and pushes. It then runs the reading library's own publish script.
- Workbench entries and posts from the Career Vault: `collect-public.mjs` reads only the vault's `Writing/Public/` folder
  (named in `.public`, not committed) and publishes only notes with `status: ready` or `status: published`.
  `Workbench/` goes to `/workbench/` (latest three on the home page, "From the workbench"), `Posts/` to `/writing/`. After the push,
  `mark-published.mjs` sets the vault notes to `status: published`. `./publish.sh --public-only` publishes just
  this folder on top of what's in `content/`, for when the Personal Vault isn't to hand.
- The notes garden: `.garden` (not committed) holds the path of one folder of linked notes in another vault. `collect.mjs --garden`
  publishes only its concept notes (`type: permanent`) and maps (`type: hub`) marked `publish: true`, to `/notes/`. Every page
  ends with "Linked from", worked out from the `[[links]]`. Each build writes the menu to `nav.json`, which the library copies.
- GitHub Actions builds and deploys to GitHub Pages on every push to `main`.
