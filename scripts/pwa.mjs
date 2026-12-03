// Turns the exported web build (dist/) into an installable web app:
// adds the manifest, iPhone home screen tags and the service worker,
// and a 404.html so links like /task/123 also work on GitHub Pages.
//
// Usage: node scripts/pwa.mjs [distDir] [baseUrl]
import { createHash } from 'node:crypto';
import { copyFileSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const base = (process.argv[3] ?? process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '');
const file = join(dist, 'index.html');
let html = readFileSync(file, 'utf8');

const head = `
    <link rel="manifest" href="${base}/manifest.webmanifest" />
    <link rel="apple-touch-icon" href="${base}/apple-touch-icon.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="Aufgaben" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="description" content="Aufgaben und Erinnerungen" />`;

const body = `
  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('${base}/sw.js', { scope: '${base}/' }).catch(function () {});
      });
    }
  </script>`;

if (!html.includes('rel="manifest"')) {
  html = html
    .replace('<html lang="en">', '<html lang="de">')
    .replace('viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no"', 'viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"')
    .replace('</head>', `${head}\n  </head>`)
    .replace('</body>', `${body}\n</body>`);
}
writeFileSync(file, html);
copyFileSync(file, join(dist, '404.html'));

// Let the service worker store every file of this build, so the app also starts offline.
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const files = walk(dist)
  .map((f) => relative(dist, f).split('\\').join('/'))
  .filter((f) => /^(_expo\/static\/|assets\/)/.test(f) && !/@[234]x\./.test(f))
  .sort();
const version = createHash('sha1').update(files.join('|') + html).digest('hex').slice(0, 10);
const swFile = join(dist, 'sw.js');
const sw = readFileSync(swFile, 'utf8')
  .replace("const VERSION = 'dev';", `const VERSION = '${version}';`)
  .replace('const FILES = [];', `const FILES = ${JSON.stringify(files.map((f) => `./${f}`))};`);
writeFileSync(swFile, sw);
console.log(`PWA files added to ${dist} (base "${base || '/'}")`);
