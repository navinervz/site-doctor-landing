// Generates one crawlable page per language (/fa/index.html, /es/index.html ...) from the English root index.html,
// plus the hreflang block and sitemap.xml. Run after editing index.html or assets/i18n.js:  node scripts/build-langs.js
// then node scripts/stamp-assets.js, so browsers pick up changed CSS/JS right away
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://sitedoctor.parsmedia.ca';
const LOCALE = { en: 'en_US', fa: 'fa_IR', ar: 'ar_AR', es: 'es_ES', fr: 'fr_FR', de: 'de_DE', tr: 'tr_TR', ru: 'ru_RU', zh: 'zh_CN', hi: 'hi_IN' };

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/i18n.js'), 'utf8'), ctx);
const LANGS = ctx.window.LANGS, I18N = ctx.window.I18N;
const codes = Object.keys(LANGS);
const url = (c) => ORIGIN + (c === 'en' ? '/' : '/' + c + '/');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');
const tr = (c, k) => (I18N[c] && I18N[c][k]) || I18N.en[k] || '';

let src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// Plain links to every language page in the footer, so crawlers can reach /fa/, /ar/ ... (the language menu is built by JS)
const langLinks = (cur) => '<!--langlinks:start--><nav class="foot-langs" aria-label="Languages">' +
  codes.map((c) => `<a href="${c === 'en' ? '/' : '/' + c + '/'}" hreflang="${c}" lang="${c}"${c === cur ? ' aria-current="page"' : ''}>${esc(LANGS[c].name)}</a>`).join(' ') +
  '</nav><!--langlinks:end-->';
src = src.replace(/<!--langlinks:start-->[\s\S]*?<!--langlinks:end-->/, langLinks('en'));

// hreflang block in the root source (between markers; created on first run)
const hreflang = () => '<!--hreflang:start-->\n' +
  ['x-default', ...codes].map((c) => `  <link rel="alternate" hreflang="${c}" href="${c === 'x-default' ? url('en') : url(c)}">`).join('\n') +
  '\n  <!--hreflang:end-->';
if (src.includes('<!--hreflang:start-->')) src = src.replace(/<!--hreflang:start-->[\s\S]*?<!--hreflang:end-->/, hreflang());
else src = src.replace(/(  <link rel="alternate" hreflang="[^"]+" href="[^"]+">\n)+/, '  ' + hreflang() + '\n');
src = src.replace(/<html lang="[^"]*" dir="[^"]*"[^>]*>/, '<html lang="en" dir="ltr" data-page-lang="en">');
fs.writeFileSync(path.join(ROOT, 'index.html'), src);

// The font each page needs first: preloaded when it is ours (/assets/fonts), or an early connection to Google Fonts for ar, zh, hi
function fontHead(c) {
  if (['ar', 'zh', 'hi'].includes(c)) return '  <link rel="preconnect" href="https://fonts.googleapis.com">\n  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>';
  const file = c === 'fa' ? 'vazirmatn-v16-arabic' : 'plus-jakarta-sans-v12-latin';
  return `  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/${file}.woff2" crossorigin>`;
}

function render(c) {
  let h = src;
  h = h.replace(/<html [^>]*>/, `<html lang="${c}" dir="${LANGS[c].dir}" data-page-lang="${c}">`);
  h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(tr(c, 'title'))}</title>`);
  h = h.replace(/(<meta name="description" content=")[^"]*(")/, `$1${attr(tr(c, 'desc'))}$2`);
  h = h.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url(c)}$2`);
  h = h.replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url(c)}$2`);
  h = h.replace(/(<meta property="og:locale" content=")[^"]*(")/, `$1${LOCALE[c]}$2`);
  h = h.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${attr(tr(c, 'title'))}$2`);
  h = h.replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${attr(tr(c, 'title'))}$2`);
  h = h.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${attr(tr(c, 'desc'))}$2`);
  h = h.replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${attr(tr(c, 'desc'))}$2`);
  h = h.replace(/<!--langlinks:start-->[\s\S]*?<!--langlinks:end-->/, langLinks(c));
  h = h.replace(/<!--font:start-->[\s\S]*?<!--font:end-->/, `<!--font:start-->\n${fontHead(c)}\n  <!--font:end-->`);
  if (c === 'fa') h = h.split('href="/guides/meta-description/" data-guide-link').join('href="/fa/guides/meta-description/" data-guide-link');
  let n = 0;
  h = h.replace(/(<(\w+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)([\s\S]*?)(<\/\2>)/g, (m, open, tag, key, inner, close) => {
    if (inner.includes('<')) { console.warn('nested markup, skipped:', key); return m; }
    n++;
    return open + esc(tr(c, key)) + close;
  });
  return { html: h, n };
}

for (const c of codes) {
  if (c === 'en') continue;
  const { html, n } = render(c);
  const dir = path.join(ROOT, c);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  console.log(c, n, 'strings');
}

// sitemap
const today = new Date().toISOString().slice(0, 10);
const alt = ['x-default', ...codes].map((c) => `    <xhtml:link rel="alternate" hreflang="${c}" href="${c === 'x-default' ? url('en') : url(c)}"/>`).join('\n');
const pages = codes.map((c) => `  <url>\n    <loc>${url(c)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${c === 'en' ? '1.0' : '0.9'}</priority>\n${alt}\n  </url>`);
for (const p of ['privacy', 'terms']) if (fs.existsSync(path.join(ROOT, p, 'index.html'))) pages.push(`  <url>\n    <loc>${ORIGIN}/${p}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>yearly</changefreq>\n    <priority>0.3</priority>\n  </url>`);
const gAlt = ['en', 'fa'].map((c) => `    <xhtml:link rel="alternate" hreflang="${c}" href="${ORIGIN}${c === 'fa' ? '/fa' : ''}/guides/meta-description/"/>`).join('\n') + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}/guides/meta-description/"/>`;
for (const pre of ['', '/fa']) if (fs.existsSync(path.join(ROOT, pre.slice(1), 'guides/meta-description/index.html'))) pages.push(`  <url>\n    <loc>${ORIGIN}${pre}/guides/meta-description/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n${gAlt}\n  </url>`);
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages.join('\n')}\n</urlset>\n`);
console.log('sitemap ok');
