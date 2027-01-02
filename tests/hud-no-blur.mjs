#!/usr/bin/env node
// Nothing that stands over the live world blurs it.
// backdrop-filter on an element over the 3D canvas, whatever its size or radius, makes the browser composite the whole canvas
// once more for every frame: 6 to 8 ms a frame at 1920 x 1080 on an Apple M5 (34 pictures a second instead of 46, measured in
// one page with the blur switched on and off). The play theme (src/ui/exploration.css) takes the blur off everything in the
// HUD with one rule. A style rule that blurs must either be for a window that covers the world, or be named in that rule.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

// Windows that cover the world, or sit inside one: the street behind them is not what the player looks at. By the part of
// the selector that names the window.
export const COVER = [
  '::backdrop', // a modal dialog's own backdrop: #ui-place, #crossing, #kw-light
  '#bigmap', '#sw-srch', '#quest-modal', '#ui-menu', '#garage', '#oss-modal', '#koop-share', '#koop-bd', // map, search, quests, menu, garage, notices, share, the start card
  '#npc-drawer', '.npc-shell', // a conversation, with its frame
  '#seoul-metro-modal', '#rc-modal', '#rc-fin', '#journey-yut-board', // the metro map, a race's start and result, a board game
  '#life-win', '#gov-win', '#pp-win', '#soc-win', '#wi-win', '#tw-win', '#sim-board', '#god-me .pn', // the full windows of the menu
  '#ph ', // inside the phone, over its own wallpaper
];
// Pages of their own, without the game's canvas.
const OTHER_PAGES = /^public\/project\//;

// Every rule `selector { ... }` in a style sheet, or in style text inside a script or a page.
export function rules(text) {
  // Comments can hold braces. They go first, line breaks kept so that the line numbers stay true.
  text = text.replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' '));
  const out = [], re = /([^{}]*)\{([^{}]*)\}/g;
  for (let m; (m = re.exec(text));) {
    const selector = m[1].split(/[;`'"]/).pop().trim();
    const line = text.slice(0, m.index + m[1].length).split('\n').length;
    out.push({ selector, body: m[2], line });
  }
  return out;
}
// The blur a rule asks for, or '' (none, or no such declaration).
export function blurOf(body) {
  const all = [...body.matchAll(/(?:^|[;\s])(?:-webkit-)?backdrop-filter\s*:\s*([^;}]+)/g)].map(m => m[1].replace(/!important/, '').trim());
  return all.find(v => v !== 'none' && v !== 'inherit' && v !== 'initial' && v !== 'unset') || '';
}
// One selector of a list, judged: 'cover', 'hud' (named in the rule of the play theme) or 'live' (neither).
export function judge(selector, hud) {
  if (COVER.some(c => selector.includes(c.trim()) && (c.endsWith(' ') ? selector.includes(c) : true))) return 'cover';
  if (hud.some(h => selector.includes(h))) return 'hud';
  return 'live';
}
// Split a selector list at the commas that are not inside brackets.
export function parts(list) {
  const out = []; let depth = 0, cur = '';
  for (const ch of list) {
    if (ch === '(' || ch === '[') depth++; else if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && !depth) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
// A selector like `:is(#a, #b:not(.c))` or `body.explore :is(#a,#b)`: each alternative by itself.
export function spread(selector) {
  const m = /^(.*?):is\(((?:[^()]|\([^()]*\))*)\)(.*)$/.exec(selector);
  return m ? parts(m[2]).flatMap(p => spread(m[1] + p + m[3])) : [selector];
}

// The rule of the play theme.
const theme = readFileSync(join(ROOT, 'src/ui/exploration.css'), 'utf8');
const own = rules(theme).filter(r => /backdrop-filter\s*:\s*none\s*!important/.test(r.body) && /^html body :is\(/.test(r.selector));
assert.equal(own.length, 1, 'the play theme takes the blur off the HUD with one rule');
// The build (lightningcss 1.33 in Vite 8) turns `backdrop-filter: X; -webkit-backdrop-filter: X` into the -webkit- one alone,
// which only Safari reads: written with both, this rule did nothing in Chrome. From the plain property it makes both.
assert.ok(!/-webkit-backdrop-filter/.test(own[0].body), 'with both names the build keeps the -webkit- one alone, and Chrome reads nothing');
const HUD = parts(/^html body :is\(([\s\S]*)\)$/.exec(own[0].selector)[1].replace(/\s+/g, ' '));
assert.ok(HUD.length >= 20 && new Set(HUD).size === HUD.length, 'the HUD list: ' + HUD.length);
assert.ok(!HUD.some(h => COVER.some(c => h.includes(c.trim()))), 'a window that covers the world is not part of the HUD');

// The parser itself.
assert.deepEqual(parts('#a, :is(#b, #c) .d, [x="1,2"]'), ['#a', ':is(#b, #c) .d', '[x="1,2"]']);
assert.deepEqual(spread('body.explore :is(#a,#b:not(.c, .d)) .e'), ['body.explore #a .e', 'body.explore #b:not(.c, .d) .e']);
assert.equal(blurOf('color: red; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px)'), 'blur(6px)');
assert.equal(blurOf('backdrop-filter: none; -webkit-backdrop-filter:none'), '');
assert.equal(blurOf('backdrop-filter:none!important'), '');
assert.equal(blurOf('-webkit-backdrop-filter: blur(4px) saturate(140%) !important'), 'blur(4px) saturate(140%)');
assert.equal(blurOf('background: red'), '');
assert.deepEqual(rules('a{x:1}\n/* note { } */\n#b, .c { backdrop-filter: blur(2px) }').map(r => [r.selector, r.line]).slice(-1), [['#b, .c', 3]]);
assert.equal(rules('const CSS = `#p{backdrop-filter:blur(3px)}`;')[0].selector, '#p');
assert.equal(judge('body.explore #bigmap', HUD), 'cover');
assert.equal(judge('#ui-place::backdrop', HUD), 'cover');
assert.equal(judge('#ph .ph-dk', HUD), 'cover');
assert.equal(judge('#phone-hint', HUD), 'live', 'a name that only begins like the phone is not inside it');
assert.equal(judge('body.explore #god-wish:not(.min,.framing)', HUD), 'hud');
assert.equal(judge('#mb-ctx .mb-ext', HUD), 'hud');
assert.equal(judge('.new-badge', HUD), 'live');

// Every style text of the game.
const files = [];
const walk = dir => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p); else if (/\.(?:css|js|html)$/.test(e.name)) files.push(p);
  }
};
walk(join(ROOT, 'src'));
for (const e of readdirSync(join(ROOT, 'public'), { withFileTypes: true })) {
  // Models, map tiles and data hold no styles, and are the bulk of the folder.
  if (e.isDirectory() && !/^(?:models|chunks|korea|north|data|people-packs|population-v1|textures|music|sfx|bus|markets|who|zones|structs)$/.test(e.name)) walk(join(ROOT, 'public', e.name));
  else if (e.isFile() && /\.(?:css|js|html)$/.test(e.name)) files.push(join(ROOT, 'public', e.name));
}
files.push(join(ROOT, 'index.html'));

const live = [], used = new Set(), seen = { cover: 0, hud: 0 };
let scanned = 0;
for (const file of files) {
  const rel = relative(ROOT, file).split('\\').join('/');
  if (OTHER_PAGES.test(rel)) continue;
  const text = readFileSync(file, 'utf8');
  if (!text.includes('backdrop-filter')) continue;
  scanned++;
  for (const r of rules(text)) {
    const blur = blurOf(r.body);
    if (!blur) continue;
    for (const one of parts(r.selector).flatMap(spread)) {
      const kind = judge(one, HUD);
      if (kind === 'live') live.push(`${rel}:${r.line}  ${one}  { backdrop-filter: ${blur} }`);
      else seen[kind]++;
      if (kind === 'hud') for (const h of HUD) if (one.includes(h)) used.add(h);
    }
  }
}
assert.ok(scanned >= 15, 'the style sheets were not found: ' + scanned);
assert.ok(seen.cover >= 15 && seen.hud >= 15, 'the scan found too little: ' + JSON.stringify(seen));
assert.deepEqual(live, [], `a blur over the live world costs 6 to 8 ms of every frame, whatever its size.
Give the element a tint instead and name it in the rule at the end of src/ui/exploration.css,
or, if it is a window that covers the world, add it to COVER in tests/hud-no-blur.mjs:\n  ` + live.join('\n  '));
// A name in the HUD rule that no style sheet blurs any more has had its blur taken out at the source: then it can leave the rule.
const idle = HUD.filter(h => !used.has(h));
assert.deepEqual(idle, [], 'named in the rule of the play theme, but blurred nowhere: ' + idle.join(', '));
// This file and the rule show nothing on screen.
assert.ok(!/[\u3131-\uD7A3\u2013\u2014\u00B7]/.test(readFileSync(fileURLToPath(import.meta.url), 'utf8')));
console.log(`[PASS] nothing over the live world blurs it: ${seen.hud} HUD rules without blur, ${seen.cover} for windows that cover the world`);
