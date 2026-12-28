// Exact dictionary matches have no capture groups. A token added by the
// translation would be shown literally. Pattern translations may reuse or
// reorder a capture, but cannot introduce one or lose its information.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const slots = text => new Set(text.match(/\{\w+\}/g) || []);

function problems(raw, requireUnique = false) {
  const entries = JSON.parse(raw);
  const issues = [], seen = new Map();
  // Read the flat string pairs as well. JSON.parse alone silently keeps
  // only the last of two conflicting translations for the same key.
  const pair = /("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")/g;
  for (const [, key, value] of raw.matchAll(pair)) {
    const source = JSON.parse(key), translation = JSON.parse(value);
    if (entries[source] !== translation) issues.push('conflicting translations: ' + source);
    // Even identical pairs disappear on the next read/write of the shipped
    // file. Catch them here before an unrelated PR tests shared-list merging.
    else if (requireUnique && seen.get(source) === translation) issues.push('duplicate translation: ' + source);
    seen.set(source, translation);
  }
  for (const [source, english] of Object.entries(entries)) {
    if (typeof english !== 'string' || !english.trim()) {
      issues.push('missing English: ' + source);
      continue;
    }
    const available = slots(source), used = slots(english);
    for (const slot of used) if (!available.has(slot)) issues.push('unknown ' + slot + ': ' + source);
    for (const slot of available) if (!used.has(slot)) issues.push('missing ' + slot + ': ' + source);
    if (/[{}]/.test(english.replace(/\{\w+\}/g, ''))) issues.push('malformed placeholder: ' + source);
  }
  return issues;
}

assert.deepEqual(problems('{"{a} {0}":"{0} {a} and {a}"}'), []);
assert.deepEqual(problems('{"plain":"{n}"}'), ['unknown {n}: plain']);
assert.deepEqual(problems('{"{1}":"one"}'), ['missing {1}: {1}']);
assert.deepEqual(problems('{"a":"{x"}'), ['malformed placeholder: a']);
assert.deepEqual(problems('{"a":" ","b":null}'), ['missing English: a', 'missing English: b']);
assert.deepEqual(problems(String.raw`{"a":"one","\u0061":"two"}`), ['conflicting translations: a']);
assert.deepEqual(problems('{"a":"one","a":"one"}'), []);
assert.deepEqual(problems('{"a":"one","b":"two","a":"one"}', true), ['duplicate translation: a']);
assert.deepEqual(problems(String.raw`{"a":"one","\u0061":"one"}`, true), ['duplicate translation: a']);
assert.deepEqual(problems(String.raw`{"a":"one","\u0061":"two"}`, true), ['conflicting translations: a']);
assert.deepEqual(problems('{"a":"one","b":"one"}', true), []);
assert.deepEqual(problems(JSON.stringify({ 'say "hi"': 'say "hello"' })), []);

const raw = fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8');
assert.deepEqual(problems(raw, true), [], 'Check English text and placeholders in public/i18n/en.json');
console.log('English dictionary checks passed');
