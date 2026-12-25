# Professional portfolio

[Visit the site](https://alirghase.github.io/)

The portfolio contains interactive information retrieval examples, coding work, technical notes and co-authored research. The reviewed Markdown in `content/` is the source for the site.

## Build and publish

Run `npm ci` and `npm run build`. Serve `public/` with a static web server to preview the deployment.

`publish.sh --dry-run` prepares the reviewed content, checks the local private-word filter and scans for contact details and private paths. When a professional writing folder is configured, the publisher includes only designated articles marked ready or published. Personal vault pages and the reading library have independent publishing settings.

GitHub Actions rebuilds and deploys the site when the main branch changes.
