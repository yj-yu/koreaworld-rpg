// Three-way merge of JSON by key, and of lists by each entry's id. Both sides may add entries in the same place.
// Numbers keep the exact digits they were written with, -0 included. Two different answers for one value stay a conflict.
export const parseExact = text => JSON.parse(text, (key, value, { source }) => typeof value === 'number' ? JSON.rawJSON(source) : value);

const text = value => value === undefined ? undefined : JSON.stringify(value);
const isMap = value => value !== null && typeof value === 'object' && !Array.isArray(value) && !JSON.isRawJSON(value);
const idOf = entry => isMap(entry) ? entry.id ?? entry.hero?.id ?? entry.path : undefined;
const isList = value => Array.isArray(value) && value.every(entry => typeof idOf(entry) === 'string') &&
  new Set(value.map(idOf)).size === value.length;
const byId = list => Object.fromEntries(list.map(entry => ['#' + idOf(entry), entry]));

// Totals: what each side added counts. Sets: whole entries are compared, because they have no id.
const TOTALS = new Set(['/totalAssets', '/layer2Assets', '/unitArchAssets']), SETS = new Set(['/circles']);
const byText = list => Object.fromEntries(list.map(entry => [text(entry), entry]));

// The order of `main` is kept. What only the branch added follows it.
export function mergeJson(base, main, branch, conflicts = [], path = '') {
  if (text(main) === text(branch) || text(branch) === text(base)) return main;
  if (text(main) === text(base)) return branch;
  if (TOTALS.has(path) && base !== undefined) return JSON.rawJSON(String(Number(text(main)) + Number(text(branch)) - Number(text(base))));
  if (SETS.has(path) && Array.isArray(main)) return Object.values(mergeJson(byText(base ?? []), byText(main), byText(branch), conflicts, path));
  if (Array.isArray(main) && [main, branch, base ?? []].every(isList))
    return Object.values(mergeJson(byId(base ?? []), byId(main), byId(branch), conflicts, path));
  if (![main, branch, base ?? {}].every(isMap)) {
    conflicts.push(path || '(whole file)');
    return main;
  }
  const merged = {};
  for (const key of new Set([...Object.keys(main), ...Object.keys(branch)])) {
    const value = mergeJson(base?.[key], main[key], branch[key], conflicts, path + '/' + key);
    if (value !== undefined) merged[key] = value;
  }
  return merged;
}

export function mergeJsonText(base, main, branch) {
  const conflicts = [], indent = main.startsWith('{\n  ') ? 2 : 0;
  const write = value => JSON.stringify(value, null, indent) + (main.endsWith('\n') ? '\n' : '');
  // With several common ancestors git hands over a base that it merged itself, conflict marks and all.
  // A side that is not JSON is a conflict for a person, like any other, and must not stop the caller.
  let parsed, old, mine;
  try { parsed = parseExact(main); old = parseExact(base); mine = parseExact(branch); }
  catch { return { conflicts: ['(one side is not readable as JSON)'] }; }
  if (write(parsed) !== main) return { conflicts: ['(this file has a layout of its own)'] };
  const merged = mergeJson(old, parsed, mine, conflicts);
  return { conflicts, text: write(merged) };
}

// Lists that many PRs add to at once. Both the merge train and scripts/merge-main.mjs settle them with mergeJsonText.
const LISTS = ['public/data/landmarks-meta.json', 'public/data/world-static.json', 'public/i18n/en.json', 'public/i18n/keep-ko.json', 'scripts/project-atlas/labels.json',
  'data/asset-watermark-registry.json', 'public/data/landmark-tree-clear.json'];
export const isSharedList = file => LISTS.includes(file) || /^scripts\/regional-landmarks\/reusable\/[\w-]+\.json$/.test(file);

// Files that a script makes from those lists. A PR need not make them again. When a PR and main both changed a group,
// the copy of main is kept whole, so that pictures, labels and counts always belong together, and a PR of its own
// brings the group up to date (scripts/generated-files.mjs --make). `whole` files are made entirely. In `parts` files only the
// matches of the patterns are made, and the rest is written by hand and merges as usual.
const COUNT = /(?<= data-atlas-count>)\d+/g, STAMP = /atlas\.js\?v=[a-f0-9]+/g;
export const GENERATED = [
  { name: 'the landmark sheet of the project page', run: [['python3', 'scripts/project-atlas/render.py']],
    whole: ['public/project/img/landmarks.webp', 'public/project/img/landmarks-full.webp'],
    parts: { 'public/project/atlas.js': [/const names = .*?;\n/g, /const cols = \d+;/g], 'public/project/index.html': [COUNT, STAMP], 'public/project/tour.html': [COUNT, STAMP] },
    // What the pictures are drawn from: scripts/generated-files.mjs draws them again when one of these changed
    // since the last sheet, or when `check` fails (labels, counts). Without `from` the group is cheap and always made.
    // tests/phone-ai-oracle.mjs --fresh compares the repository context with what its script builds.
    from: ['public/data/landmarks-meta.json', 'public/data/world-static.json', 'scripts/project-atlas/', 'public/models/', 'src/landmarks/'],
    check: ['tests/project-atlas.mjs', '--fresh'] },
  { name: 'the repository context of the phone', run: [['node', 'scripts/build-repo-context.mjs']],
    whole: ['public/data/repo-context.json'], parts: {} },
];
export const groupOf = file => GENERATED.find(group => group.whole.includes(file) || file in group.parts);

// `text` with every made part replaced by the one that `from` has in the same place. null when the two do not line up.
export function keepParts(text, from, patterns) {
  for (const pattern of patterns) {
    const theirs = from.match(pattern) || [], mine = text.match(pattern) || [];
    if (!theirs.length || theirs.length !== mine.length) return null;
    let i = 0;
    text = text.replace(pattern, () => theirs[i++]);
  }
  return text;
}
