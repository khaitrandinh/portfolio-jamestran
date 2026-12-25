import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// Defaults to '/' (custom domain). Set BASE_PATH=/sub-path to check a subpath deployment.
const BASE = (process.env.BASE_PATH || '/').replace(/\/+$/, '');
const errors = [];
const index = 'dist/index.html';

if (!existsSync(index)) {
  console.error('FAIL: dist/index.html not found');
  process.exit(1);
}

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
  });
}

const html = readFileSync(index, 'utf8');
if (!/<title>/.test(html)) errors.push('dist/index.html: missing <title>');

const VI = /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i;
for (const file of walk('dist')) {
  const src = readFileSync(file, 'utf8');
  if (!/<html lang="en"/.test(src)) errors.push(`${file}: missing <html lang="en"`);
  const visible = src.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  const vm = visible.match(VI);
  if (vm) errors.push(`${file}: Vietnamese character "${vm[0]}" found in site content`);
  for (const m of src.matchAll(/href="(\/[^"]*)"/g)) {
    const href = m[1];
    if (href.startsWith('//')) continue;
    if (href !== BASE && !href.startsWith(BASE + '/')) {
      errors.push(`${file}: internal link missing ${BASE} prefix: ${href}`);
    }
  }
}

// Home page sections.
for (const id of ['projects', 'about', 'experience', 'contact']) {
  if (!html.includes(`id="${id}"`)) errors.push(`dist/index.html: missing id="${id}"`);
  if (!html.includes(`href="#${id}"`)) errors.push(`dist/index.html: nav anchor href="#${id}" missing or prefixed`);
}
{
  const nav = (html.match(/<nav[^>]*>([\s\S]*?)<\/nav>/) || [, ''])[1];
  const labels = [...nav.matchAll(/<a[^>]*>([^<]*)<\/a>/g)].map((m) => m[1].trim()).join('|');
  if (labels !== 'Projects|About|Experience|Contact') errors.push(`dist/index.html: nav labels are "${labels}"`);
}
const projectCount = (html.match(/data-project/g) || []).length;
if (projectCount !== 3) errors.push(`dist/index.html: expected 3 data-project, found ${projectCount}`);
// Email must NOT appear in built HTML (anti-scraping); it is assembled by JS from data-u/data-d.
if (!html.includes('data-email')) errors.push('dist/index.html: missing data-email contact button');
for (const file of walk('dist')) {
  if (!file.endsWith('.html')) continue;
  const raw = readFileSync(file, 'utf8');
  const src = raw.replace(/<script[\s\S]*?<\/script>/g, '');
  if (/mailto:/i.test(src)) errors.push(`${file}: contains plain mailto: link (email must be obfuscated)`);
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(src.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, ''))) errors.push(`${file}: contains a plain email address`);
}
if (html.includes(`href="${BASE}/#`)) errors.push(`dist/index.html: hash link wrongly prefixed with ${BASE}`);

// Reduced-motion blocks may only set `animation: none` / `transition: none` (never shorten durations).
const astroDir = 'dist/_astro';
if (existsSync(astroDir)) {
  for (const f of readdirSync(astroDir).filter((n) => n.endsWith('.css'))) {
    const css = readFileSync(join(astroDir, f), 'utf8');
    const re = /@media[^{]*prefers-reduced-motion[^{]*\{/g;
    let m;
    while ((m = re.exec(css))) {
      let depth = 1, i = re.lastIndex;
      while (i < css.length && depth > 0) {
        if (css[i] === '{') depth++;
        else if (css[i] === '}') depth--;
        i++;
      }
      const block = css.slice(re.lastIndex, i);
      for (const prop of ['animation-duration', 'animation-iteration-count']) {
        if (block.includes(prop)) errors.push(`${astroDir}/${f}: prefers-reduced-motion block contains ${prop}`);
      }
    }
  }
}

// Caret must stay solid under reduced motion (animation: none), while the base rule blinks.
{
  const chunks = [];
  if (existsSync(astroDir)) {
    for (const f of readdirSync(astroDir).filter((n) => n.endsWith('.css'))) chunks.push(readFileSync(join(astroDir, f), 'utf8'));
  }
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) chunks.push(m[1]);
  const css = chunks.join('\n');
  const norm = css.replace(/\s+/g, '');
  if (!/\.caret[^{}]*\{[^{}]*animation:[^;}]*blink/.test(norm)) errors.push('built CSS: base .caret rule lacks blink animation');
  let ok = false;
  const re = /@media[^{]*prefers-reduced-motion[^{]*\{/g;
  let m;
  while ((m = re.exec(css))) {
    let depth = 1, i = re.lastIndex;
    while (i < css.length && depth > 0) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') depth--;
      i++;
    }
    const block = css.slice(re.lastIndex, i).replace(/\s+/g, '');
    if (/\.caret[^{}]*\{[^{}]*animation:none/.test(block)) ok = true;
  }
  if (!ok) errors.push('built CSS: no prefers-reduced-motion block sets animation:none for .caret');
}

// Sticky nav must not cover anchor targets.
{
  let found = false;
  if (existsSync(astroDir)) {
    for (const f of readdirSync(astroDir).filter((n) => n.endsWith('.css'))) {
      if (/scroll-(padding|margin)-top/.test(readFileSync(join(astroDir, f), 'utf8'))) found = true;
    }
  }
  if (!found && /scroll-(padding|margin)-top/.test(html)) found = true;
  if (!found) errors.push('built CSS missing scroll-padding-top / scroll-margin-top');
}

// Shared infrastructure: js class set inline in <head>, reveal CSS, no external scripts, JS budget.
{
  const head = (html.match(/<head[^>]*>([\s\S]*?)<\/head>/) || [, ''])[1];
  const inline = [...head.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (!inline.some((s) => /classList\.add\(\s*['"]js['"]\s*\)/.test(s))) errors.push('dist/index.html: no inline <head> script adding class "js" to <html>');
  if (/<script[^>]*\bsrc=["']?https?:/i.test(html)) errors.push('dist/index.html: external <script src="http...">');
  let cssAll = '';
  let jsGz = 0;
  let jsAll = '';
  if (existsSync(astroDir)) {
    for (const f of readdirSync(astroDir)) {
      const buf = readFileSync(join(astroDir, f));
      if (f.endsWith('.css')) cssAll += buf.toString('utf8');
      if (f.endsWith('.js')) {
        jsGz += gzipSync(buf).length;
        jsAll += buf.toString('utf8') + '\n';
      }
    }
  }
  // Astro inlines small bundled scripts into the HTML; count those too.
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) jsGz += gzipSync(Buffer.from(m[1])).length;
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) cssAll += m[1];
  if (!cssAll.includes('.is-revealed')) errors.push('built CSS: missing .is-revealed');
  if (!/html:not\(\.js\)[^{}]*\[data-email\][^{}]*\{[^{}]*display:\s*none/.test(cssAll)) errors.push('built CSS: no rule hides [data-email] under html:not(.js)');
  if (!/@media\s+screen\s*\{\s*\.js \[data-reveal\]:not\(\.is-revealed\)/.test(cssAll)) errors.push('built CSS: hidden-until-revealed rule is not wrapped in @media screen');
  // Reveal robustness: no ratio threshold on whole (possibly tall) sections, and a failsafe exists.
  const allInline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n') + '\n' + jsAll;
  {
    // The reveal observer is the one with a rootMargin; its threshold must be exactly 0.
    const th = (allInline.match(/\{threshold:([^,}]+),rootMargin:/) || [, null])[1];
    if (th === null) errors.push('reveal observer options {threshold,rootMargin} not found in inline scripts');
    else if (Number(th) !== 0) errors.push(`reveal observer threshold is ${th}, expected 0 (tall sections may never reveal)`);
  }
  if (!/setTimeout/.test(inline.join('\n')) || !inline.join('\n').includes('is-revealed')) errors.push('inline <head> script lacks reveal failsafe timer');
  if (!/data-inview[\s\S]{0,200}try\{[\s\S]{0,60}\}catch/.test(allInline)) errors.push('initInView lacks try/catch failsafe');
  console.log(`client JS gzip total: ${jsGz} bytes (budget 10240)`);
  if (jsGz >= 10240) errors.push(`client JS gzip ${jsGz} >= 10240 bytes`);
}

// Styleguide page must exist with its three sections.
const sg = 'dist/styleguide/index.html';
if (!existsSync(sg)) {
  errors.push(`${sg} not found`);
} else {
  const sgHtml = readFileSync(sg, 'utf8');
  for (const id of ['colors', 'type', 'components']) {
    if (!sgHtml.includes(`id="${id}"`)) errors.push(`${sg}: missing id="${id}"`);
  }
}

// Logo and icons.
{
  const head = (html.match(/<head[^>]*>([\s\S]*?)<\/head>/) || [, ''])[1];
  const P = BASE + '/';
  for (const [rel, file] of [['icon', 'favicon.svg'], ['alternate icon', 'favicon.ico'], ['apple-touch-icon', 'apple-touch-icon.png']]) {
    const re = new RegExp(`<link[^>]*rel="${rel}"[^>]*href="${P}${file.replace('.', '\\.')}"|<link[^>]*href="${P}${file.replace('.', '\\.')}"[^>]*rel="${rel}"`);
    if (!re.test(head)) errors.push(`dist/index.html: <head> missing ${rel} link to ${P}${file}`);
    if (!existsSync(join('dist', file))) errors.push(`dist/${file} not found`);
  }
  if (existsSync('dist/favicon.svg')) {
    const fv = readFileSync('dist/favicon.svg', 'utf8');
    if (!fv.includes('#0F2238') || !fv.includes('#1677FF')) errors.push('dist/favicon.svg: missing brand colours');
    if (/<script/i.test(fv)) errors.push('dist/favicon.svg: contains <script');
  }
  const logoLink = (html.match(/<a[^>]*class="[^"]*\blogo\b[^"]*"[^>]*>([\s\S]*?)<\/a>/) || [, ''])[1];
  if (!/<svg[^>]*aria-hidden="true"/.test(logoLink) || !logoLink.includes('fill="currentColor"')) errors.push('dist/index.html: nav logo link lacks inline svg with aria-hidden and fill="currentColor"');
  if (html.includes('<title>JamesTran JT Monogram Logo</title>')) errors.push('dist/index.html: logo <title> copied into page');
}

// Hero portrait and PayoutFlow animation.
{
  const img = (html.match(/<img[^>]*alt="Portrait of James Tran"[^>]*>/) || [''])[0];
  if (!img) errors.push('dist/index.html: missing <img alt="Portrait of James Tran">');
  else {
    for (const attr of ['width="320"', 'height="320"', 'fetchpriority="high"']) {
      if (!img.includes(attr)) errors.push(`dist/index.html: portrait <img> missing ${attr}`);
    }
    if (/loading="lazy"/.test(img)) errors.push('dist/index.html: portrait <img> must not be loading="lazy"');
    const src = (img.match(/\bsrc="([^"]*)"/) || [, ''])[1];
    if (!src.startsWith(`${BASE}/portrait.webp`)) errors.push(`dist/index.html: portrait src "${src}" does not start with ${BASE}/portrait.webp`);
  }
  for (const f of ['portrait.webp', 'portrait-192.webp', 'portrait-320.webp']) {
    if (!existsSync(`dist/${f}`)) errors.push(`dist/${f} not found`);
  }
  if (img) {
    const srcset = (img.match(/\bsrcset="([^"]*)"/) || [, ''])[1];
    for (const f of ['portrait-192.webp', 'portrait-320.webp', 'portrait.webp']) {
      if (!srcset.includes(`${BASE}/${f} `)) errors.push(`dist/index.html: portrait srcset missing ${BASE}/${f}`);
    }
    if (!/\bsizes="[^"]+"/.test(img)) errors.push('dist/index.html: portrait <img> missing sizes');
  }
  if (!/<figure[^>]*role="img"[^>]*aria-label="[^"]*payout[^"]*"|<figure[^>]*aria-label="[^"]*payout[^"]*"[^>]*role="img"/i.test(html)) {
    errors.push('dist/index.html: missing <figure role="img"> with payout aria-label');
  }
  let pos = -1;
  for (const label of ['Batch', '2FA', 'Hold wallet', 'Split sub-orders', 'Settlement']) {
    const at = html.indexOf(`>${label}<`, pos + 1);
    if (at === -1) { errors.push(`dist/index.html: PayoutFlow step "${label}" missing or out of order`); break; }
    pos = at;
  }
}

// Hero glow + photo card: decorative .glow (aria-hidden), teal --color-glow token, gradients only
// (no blur filters), 880w portrait in the srcset, and no invented availability claim.
{
  if (!/<div[^>]*class="[^"]*\bglow\b[^"]*"[^>]*aria-hidden="true"|<div[^>]*aria-hidden="true"[^>]*class="[^"]*\bglow\b/.test(html)) {
    errors.push('dist/index.html: missing decorative <div class="glow" aria-hidden="true">');
  }
  let css = '';
  if (existsSync(astroDir)) for (const f of readdirSync(astroDir).filter((n) => n.endsWith('.css'))) css += readFileSync(join(astroDir, f), 'utf8');
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) css += m[1];
  if (!css.includes('--color-glow')) errors.push('built CSS: missing --color-glow token');
  if (/blur\(/.test(css)) errors.push('built CSS: contains blur( (glow must use gradients only)');
  const img = (html.match(/<img[^>]*alt="Portrait of James Tran"[^>]*>/) || [''])[0];
  const srcset = (img.match(/\bsrcset="([^"]*)"/) || [, ''])[1];
  if (!srcset.includes(`${BASE}/portrait-880.webp 880w`)) errors.push('dist/index.html: portrait srcset missing portrait-880.webp 880w');
  if (!existsSync('dist/portrait-880.webp')) errors.push('dist/portrait-880.webp not found');
  for (const file of walk('dist')) {
    if (/available for projects/i.test(readFileSync(file, 'utf8'))) errors.push(`${file}: contains "Available for projects"`);
  }
}

// Metrics strip: four count-up elements whose text is the final value.
{
  const els = [...html.matchAll(/<([a-z0-9]+)([^>]*\bdata-countup\b[^>]*)>([^<]*)<\/\1>/g)];
  const want = ['0.4', '45', '70', '200'];
  const got = els.map((m) => (m[2].match(/data-to="([^"]*)"/) || [, ''])[1]);
  if (got.join('|') !== want.join('|')) errors.push(`dist/index.html: data-countup data-to values are "${got.join('|')}", expected "${want.join('|')}"`);
  els.forEach((m, i) => {
    if (m[3].trim() !== want[i]) errors.push(`dist/index.html: data-countup #${i + 1} text is "${m[3].trim()}", expected "${want[i]}"`);
  });
  const total = els.length;
  if (total !== 4) errors.push(`dist/index.html: expected 4 data-countup, found ${total}`);
  for (const label of ['one analytics chart after SQL tuning', 'lower Nami Sea latency (15s → 7–8s)', 'less time spent debugging agents', 'partners in the referral system']) {
    if (!html.includes(label)) errors.push(`dist/index.html: metric label "${label}" missing`);
  }
}

// Project card visuals: each of the 3 cards has a .visual frame holding a <figure role="img">
// with a distinct, non-empty aria-label; the frame has aspect-ratio 16/9 in the built CSS;
// the only figures shown as text inside a visual are the ones from the CV.
{
  const cards = [...html.matchAll(/<article[^>]*\bdata-project\b[^>]*>([\s\S]*?)<\/article>/g)].map((m) => m[1]);
  if (cards.length !== 3) errors.push(`dist/index.html: expected 3 <article data-project>, found ${cards.length}`);
  const labels = [];
  const ALLOWED = new Set(['15s', '7–8s', '200+', '2-tier', '4-tier']);
  cards.forEach((card, n) => {
    const at = card.search(/<div[^>]*class="[^"]*\bvisual\b[^"]*"/);
    if (at === -1) { errors.push(`project card #${n + 1}: missing .visual frame`); return; }
    const fig = card.slice(at).match(/<figure([^>]*)>([\s\S]*?)<\/figure>/);
    if (!fig) { errors.push(`project card #${n + 1}: .visual has no <figure>`); return; }
    const attrs = fig[1];
    if (!/\brole="img"/.test(attrs)) errors.push(`project card #${n + 1}: visual <figure> lacks role="img"`);
    if (!/\bdata-play\b/.test(attrs)) errors.push(`project card #${n + 1}: visual <figure> lacks data-play`);
    const label = (attrs.match(/\baria-label="([^"]*)"/) || [, ''])[1].trim();
    if (!label) errors.push(`project card #${n + 1}: visual <figure> has empty aria-label`);
    labels.push(label);
    const inner = fig[2];
    // Every direct child of the figure must be aria-hidden.
    let depth = 0;
    let direct = 0;
    for (const t of inner.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g)) {
      const [, close, , rest, self] = t;
      if (close) { depth--; continue; }
      if (depth === 0) {
        direct++;
        if (!/aria-hidden="true"/.test(rest)) errors.push(`project card #${n + 1}: visual child <${t[2]}> lacks aria-hidden="true"`);
      }
      if (!self) depth++;
    }
    if (!direct) errors.push(`project card #${n + 1}: visual <figure> is empty`);
    const text = inner.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]*>/g, ' ').replace(/&ndash;/g, '–').replace(/&amp;/g, '&');
    for (const tok of text.match(/\S*\d\S*/g) || []) {
      if (!ALLOWED.has(tok)) errors.push(`project card #${n + 1}: visual shows figure "${tok}" not in the CV whitelist`);
    }
  });
  if (labels.length === 3 && new Set(labels).size !== 3) errors.push('project card visuals: aria-labels are not distinct');
  let cssAll = '';
  if (existsSync(astroDir)) for (const f of readdirSync(astroDir).filter((n) => n.endsWith('.css'))) cssAll += readFileSync(join(astroDir, f), 'utf8');
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) cssAll += m[1];
  if (!/\.visual[^{}]*\{[^{}]*aspect-ratio:16\/9/.test(cssAll.replace(/\s+/g, ''))) errors.push('built CSS: .visual frame lacks aspect-ratio: 16/9');
}

// Blue-green deploy animation: a role="img" figure whose aria-label mentions blue-green, inside #experience.
{
  const sec = html.match(/<section[^>]*\bid="experience"[^>]*>([\s\S]*?)<\/section>/);
  if (!sec) errors.push('dist/index.html: #experience section not found');
  else {
    const figs = [...sec[1].matchAll(/<figure([^>]*)>/g)].map((m) => m[1]);
    const ok = figs.some((a) => /\brole="img"/.test(a) && /\bdata-play\b/.test(a) && /aria-label="[^"]*blue-green[^"]*"/.test(a));
    if (!ok) errors.push('#experience: no <figure role="img" data-play> with aria-label containing "blue-green"');
    if (!sec[1].includes('blue-green, zero-downtime deploys')) errors.push('#experience: caption "blue-green, zero-downtime deploys" missing');
  }
}

if (errors.length) {
  console.error('FAIL:\n' + errors.map((e) => ' - ' + e).join('\n'));
  process.exit(1);
}
console.log('check-dist: OK');
