import { createServer } from 'node:http';
import { POSTS } from '../content/blog';

// Local-only fixture for the SEO job; never used by the application in production.
let unavailable = false;
const posts = POSTS.filter((post) => post.status === 'published').map((post) => ({
  ...post, createdAt: post.publishedAt, publishedAt: post.publishedAt,
}));
createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1:4319');
  if (url.pathname === '/__test/unavailable') {
    unavailable = url.searchParams.get('value') === '1';
    res.writeHead(204).end(); return;
  }
  if (unavailable) { res.writeHead(503).end(); return; }
  const match = /^\/api\/public\/blog(?:\/([^/]+))?\/?$/.exec(url.pathname);
  if (!match) { res.writeHead(404).end(); return; }
  const lang = url.searchParams.get('language');
  const matching = posts.filter((p) => p.language === lang);
  const result = match[1] ? matching.find((p) => p.slug === decodeURIComponent(match[1])) : matching;
  if (!result) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(result));
}).listen(4319, '127.0.0.1', () => console.log('SEO fixture listening on 127.0.0.1:4319'));
