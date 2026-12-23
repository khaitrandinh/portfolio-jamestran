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

if (errors.length) {
  console.error('FAIL:\n' + errors.map((e) => ' - ' + e).join('\n'));
  process.exit(1);
}
console.log('check-dist: OK');
