import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BASE = '/james-tran';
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
if (!html.includes('lang="vi"')) errors.push('dist/index.html: missing lang="vi"');
if (!/<title>/.test(html)) errors.push('dist/index.html: missing <title>');

for (const file of walk('dist')) {
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(/href="(\/[^"]*)"/g)) {
    const href = m[1];
    if (href.startsWith('//')) continue;
    if (href !== BASE && !href.startsWith(BASE + '/')) {
      errors.push(`${file}: internal link missing ${BASE} prefix: ${href}`);
    }
  }
}

// Reduced-motion must only disable transitions, never animations (hero caret blink).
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

if (errors.length) {
  console.error('FAIL:\n' + errors.map((e) => ' - ' + e).join('\n'));
  process.exit(1);
}
console.log('check-dist: OK');
