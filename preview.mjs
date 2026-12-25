// Preview the portfolio deployment on localhost.
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';

const site = fs.realpathSync('public');
const version = () => String(fs.statSync(path.join(site, 'index.html')).mtimeMs);
const types = {'.html':'text/html; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg',
  '.svg':'image/svg+xml', '.css':'text/css', '.js':'text/javascript', '.json':'application/json', '.xml':'application/xml'};

http.createServer((req,res) => {
  res.setHeader('Cache-Control','no-store');
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/revision') return res.end(version());
    const route = decodeURIComponent(url.pathname);
    const file = fs.realpathSync(path.join(site, route, route.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(site + path.sep) && file !== site) throw Error();
    if (fs.statSync(file).isDirectory()) {
      res.writeHead(302,{Location:url.pathname.replace(/^\/+/,'/') + '/' + url.search});
      return res.end();
    }
    let data = fs.readFileSync(file);
    const ext = path.extname(file);
    if (ext === '.html') {
      data = data.toString().replace(/<script data-goatcounter.*?<\/script>/,'').replace('</body>',`
<script>
setInterval(async () => {
  try {
    const res = await fetch('/revision');
    if (res.ok && await res.text() !== '${version()}') location.reload();
  } catch {}
}, 1500);
</script></body>`);
    }
    res.setHeader('Content-Type',types[ext] || 'application/octet-stream');
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Page unavailable in the local build');
  }
}).listen(8793, '127.0.0.1', () => console.log('Preview at http://127.0.0.1:8793/'));
