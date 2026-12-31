// Builds the site into dist/: one page per language, images and self-hosted fonts.
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import config from './site/config.js';
import { LANGS, page, privacyPage, privacyPath } from './site/page.js';

// Files are overwritten and leftovers removed at the end: emptying dist/ breaks the local server while it runs.
const written = new Set();
for (const d of ['img', 'fonts']) mkdirSync(`dist/${d}`, { recursive: true });
const write = (path, content) => { written.add(path); writeFileSync(`dist/${path}`, content); };
const copy = (origin, path) => written.has(path) || write(path, readFileSync(origin));

for (const [id] of LANGS) {
  const privacyDir = privacyPath(id).slice(1);
  mkdirSync(`dist/${privacyDir}`, { recursive: true });
  write(`${id}/index.html`, page(id, config));
  write(`${privacyDir}index.html`, privacyPage(id, config));
}
for (const f of ['app.js', 'style.css', '404.html', '_headers']) copy(`site/${f}`, f);
for (const f of readdirSync('art')) if (f.endsWith('.png') && !f.startsWith('obj-')) copy(`art/${f}`, `img/${f}`);

// Fonts are served from the site itself, so visits are never sent to Google Fonts.
const faces = (pkg, sheet) => readFileSync(`node_modules/@fontsource/${pkg}/${sheet}.css`, 'utf8').match(/@font-face\s*\{[^}]*\}/g).map((css) => ({ pkg, css }));
const covers = (css, text) => {
  const ranges = (css.match(/unicode-range:\s*([^;}]+)/)?.[1] || 'U+0-10FFFF').split(',').map((r) => r.trim().slice(2).split('-').map((n) => parseInt(n, 16)));
  return [...text].some((c) => ranges.some(([a, b = a]) => c.codePointAt(0) >= a && c.codePointAt(0) <= b));
};
const families = [['jersey-15', '400'], ['dotgothic16', '400'], ['zen-kaku-gothic-new', '400'], ['zen-kaku-gothic-new', '700']];
const LETTERS = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
function countryNames(id) {
  const region = new Intl.DisplayNames([id], { type: 'region', fallback: 'none' });
  return LETTERS.flatMap((a) => LETTERS.map((b) => region.of(a + b) || '')).join('');
}
for (const [id] of LANGS) {
  // Only the font slices holding letters that this language's pages can show.
  const text = page(id, config) + privacyPage(id, config) + countryNames(id);
  const japanese = [...text].filter((c) => c.codePointAt(0) > 0x2e7f).join('');
  const use = families.flatMap(([pkg, sheet]) => faces(pkg, sheet).filter((c) => covers(c.css, pkg === 'dotgothic16' || (id === 'ja' && pkg !== 'jersey-15') ? japanese : text)));
  write(`fonts/${id}.css`, use.map(({ pkg, css }) => {
    for (const [, file] of css.matchAll(/url\(\.\/files\/([^)]+)\)/g)) copy(`node_modules/@fontsource/${pkg}/files/${file}`, `fonts/${file}`);
    return css.replaceAll('./files/', '/fonts/').replace(/\s+/g, ' ');
  }).join('\n'));
}

if (config.url) {
  const links = LANGS.map(([id]) => `<xhtml:link rel="alternate" hreflang="${id}" href="${config.url}/${id}/"/>`).join('');
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${LANGS.map(([id]) => `<url><loc>${config.url}/${id}/</loc>${links}</url>`).join('')}</urlset>\n`);
  write('robots.txt', `User-agent: *\nDisallow: /api/\nSitemap: ${config.url}/sitemap.xml\n`);
} else {
  write('robots.txt', 'User-agent: *\nDisallow: /\n');
}
for (const f of readdirSync('dist', { recursive: true })) {
  if (statSync(`dist/${f}`).isFile() && !written.has(f.replaceAll('\\', '/'))) rmSync(`dist/${f}`);
}
console.log(`Site ready in dist/${config.url ? '' : ' (no domain: search engines will not index it)'}`);
