// Lists interface strings in src/ with no Hindi translation (website
// dictionaries + src/i18n/mobileHindi.ts). Run: npx tsx scripts/hindi-coverage.mts
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import * as web from '../src/web/i18n/index.ts';
import { mobileHindi } from '../src/i18n/mobileHindi.ts';

const dict: Record<string, string> = { ...web.baseHindi };
for (const d of web.ORDERED_DICTIONARIES) Object.assign(dict, d);
Object.assign(dict, mobileHindi);

const files: string[] = [];
const walk = (d: string) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? f !== 'web' && walk(join(d, f)) : /\.tsx?$/.test(f) && files.push(join(d, f))));
walk('src');

const patterns = [
  /\b(?:t|translate)\(\s*(['"`])((?:(?!\1)[^\\]|\\.)+?)\1/g,
  /\b(?:title|label|description|eyebrow|message|text|detail|hint|accessibilityLabel|accessibilityHint|placeholder)=(["'])((?:(?!\1).)+?)\1/g,
  /<(?:Notice|Badge)\b[^>]*>\s*([^<{}][^<{}]*?)\s*<\/(?:Notice|Badge)>/g,
  /<(?:Notice|Badge)\b[^>]*>\s*\{\s*(["'])((?:(?!\1).)+?)\1\s*\}\s*<\/(?:Notice|Badge)>/g,
];
const missing = new Map<string, string>();
for (const file of files) {
  const src = readFileSync(file, 'utf8');
  for (const re of patterns) {
    for (const m of src.matchAll(re)) {
      const raw = (m[2] ?? m[1]).replace(/\\'/g, "'").replace(/\s+/g, ' ').trim();
      if (!raw || /[\u0900-\u097F]/.test(raw) || !/[a-z]/i.test(raw) || raw.includes('${')) continue;
      if (/^[a-z0-9_\-./@:]+$/.test(raw) && !raw.includes(' ')) continue; // ids, routes
      if (!Object.hasOwn(dict, raw)) missing.set(raw, file);
    }
  }
}
const out = [...missing.keys()].sort();
console.log(JSON.stringify(out, null, 0));
console.error(`${out.length} strings without Hindi`);
