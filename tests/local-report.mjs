import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reportDraft, labels } from '../public/contribute/report.js';

const template = readFileSync('.github/ISSUE_TEMPLATE/bug_report.yml', 'utf8');
for (const key of ['location', 'symptom']) assert.ok(template.includes('id: ' + key + '\n'));
const html = readFileSync('public/contribute/report.html', 'utf8');
for (const [, k] of html.matchAll(/data-t="([^"]+)"/g)) assert.ok(labels[k].every(Boolean), k);
for (const path of ['index.html', 'public/project/index.html', 'public/contribute/index.html', 'README.md']) {
  assert.match(readFileSync(path, 'utf8'), /report\.html/);
}
const place = '부산역 #2 & 3 + 광장';
const seen = '걸어서 이동\n출입구 <앞>에서 멈춤';
for (const kind of ['road', 'place', 'people']) for (const lang of [0, 1]) {
  const source = 'https://example.org/?q=1&map=2#entry';
  const draft = reportDraft(kind, ' ' + place, seen + ' ', source, lang);
  const url = new URL(draft.url);
  assert.equal(url.origin + url.pathname, 'https://github.com/yj-yu/koreaworld-rpg/issues/new');
  const title = '[' + labels[kind][lang] + '] ' + place;
  const symptom = seen + '\n\n' + labels.expected[lang] + '\n' + source;
  assert.deepEqual(Object.fromEntries(url.searchParams), { template: 'bug_report.yml', title, location: place, symptom });
  assert.equal(draft.text, title + '\n\n' + symptom);
  assert.equal(reportDraft(kind, place, seen, '  ', lang).text, title + '\n\n' + seen);
}
console.log('[PASS] Local reports: template, 3 topics, 2 languages, UTF-8 and links');
