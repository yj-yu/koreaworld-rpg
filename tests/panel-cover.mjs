// public/lib/panel-cover.js: a panel hides the game canvas only if it lies over all of it and is opaque.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { panelCover } from '../public/lib/panel-cover.js';

const styles = new Map();
const el = (box, style, parent = null) => {
  const e = { nodeType: 1, parentElement: parent, getBoundingClientRect: () => ({ left: box[0], top: box[1], right: box[0] + box[2], bottom: box[1] + box[3] }) };
  styles.set(e, { display: 'block', visibility: 'visible', opacity: '1', backgroundColor: 'rgba(0, 0, 0, 0)', ...style });
  return e;
};
let reads = 0;
const view = { getComputedStyle: e => { reads++; return styles.get(e); } };
const canvas = el([0, 0, 1920, 1080], {});
const body = el([0, 0, 1920, 1080], {});
const dialog = el([0, 0, 1920, 1080], { backgroundColor: 'rgba(7, 20, 36, 0.314)' }, body);
const map = el([0, 0, 1920, 1080], { backgroundColor: 'rgb(18, 35, 56)' }, dialog);
let open = [];
const hides = panelCover(canvas, () => open, { view });
const fresh = panel => panelCover(canvas, () => [panel], { view })(0);

assert.equal(hides(0), false, 'nothing open');
assert.equal(reads, 0, 'and nothing read for it');
open = [false, map];
assert.equal(hides(16), true, 'the full-screen map hides the canvas');
const first = reads;
for (let t = 32; t < 250; t += 16) hides(t);
assert.equal(reads, first, 'style and layout are read at most every quarter second');

// Whatever lets the street show through hides nothing.
assert.equal(fresh(el([0, 0, 1920, 1080], { backgroundColor: 'rgba(9, 23, 39, 0.9)' }, body)), false, 'a see-through colour');
assert.equal(fresh(el([0, 0, 1920, 1080], { backgroundColor: 'rgb(18 35 56 / 0.5)' }, body)), false, 'the same in the newer notation');
assert.equal(fresh(el([0, 0, 1920, 1080], { backgroundColor: 'rgb(18 35 56 / 1)' }, body)), true);
assert.equal(fresh(el([0, 0, 1920, 1080], {}, body)), false, 'no colour of its own');
assert.equal(fresh(el([0, 0, 1920, 1080], { backgroundColor: 'rgb(18, 35, 56)', opacity: '0.6' }, body)), false, 'still fading in');
assert.equal(fresh(el([0, 0, 1920, 1080], { backgroundColor: 'rgb(18, 35, 56)' }, el([0, 0, 1920, 1080], { opacity: '0.4' }, body))), false, 'inside something that fades');
assert.equal(fresh(el([0, 0, 1920, 1080], { backgroundColor: 'rgb(18, 35, 56)' }, el([0, 0, 1920, 1080], { visibility: 'hidden' }, body))), false);
assert.equal(fresh(el([0, 0, 1920, 1080], { backgroundColor: 'rgb(18, 35, 56)' }, el([0, 0, 0, 0], { display: 'none' }, body))), false);
assert.equal(fresh(el([200, 100, 1200, 800], { backgroundColor: 'rgb(18, 35, 56)' }, body)), false, 'a window that leaves street around it');
assert.equal(fresh(el([0, 0, 1920, 1000], { backgroundColor: 'rgb(18, 35, 56)' }, body)), false, 'a strip left free at the bottom');
assert.equal(fresh(el([-.2, -.2, 1920.4, 1080.4], { backgroundColor: 'rgb(18, 35, 56)' }, body)), true, 'sub-pixel layout still covers');

// Closing answers at once, without waiting for the next reading, and the next opening is read anew.
open = [];
assert.equal(hides(260), false);
styles.get(map).opacity = '0.2';
open = [map];
assert.equal(hides(262), false, 'read again right after it reopens');
styles.get(map).opacity = '1';
assert.equal(hides(400), false, 'within the quarter second the last reading stands');
assert.equal(hides(520), true);

// A canvas is taken as painted opaque by whoever hands it over: only where it lies and what fades above it are read.
{
  const big = el([-300, -200, 2600, 1700], {}, dialog); big.tagName = 'CANVAS';
  assert.equal(fresh(big), true, 'the map canvas over the whole window');
  const edge = el([0, 120, 2600, 1700], {}, dialog); edge.tagName = 'CANVAS';
  assert.equal(fresh(edge), false, 'dragged to its edge: the blurred street shows above it');
  const fading = el([-300, -200, 2600, 1700], {}, el([0, 0, 1920, 1080], { opacity: '0.5' }, body)); fading.tagName = 'CANVAS';
  assert.equal(fresh(fading), false);
}

// The loop asks only in play and only about a map that is painted: the base is filled before anything else is drawn on it, and
// a resize, which clears a canvas, is known by its size no longer being the base's.
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
assert.match(main, /panelCover\(renderer\.domElement, \(\) => \[map\.bigPainted && \(mapCanvas \|\|= D\.getElementById\('bigc'\)\), R\.search\?\.open && st\.placeMap\]\)/);
assert.match(main, /st\.covered = !unseen && panelHides\(t0\);\n  const show = ready && \(blank \|\| requested \|\| !unseen && !st\.covered \|\| unseen && ldEl\.style\.display === 'none' \|\|/);
assert.match(readFileSync(new URL('../src/map.js', import.meta.url), 'utf8'), /get bigPainted\(\) \{ return !!\(api\.bigOpen && large\?\.painted\); \}/);
const large = readFileSync(new URL('../public/app-ext/large-map.js', import.meta.url), 'utf8');
assert.match(large, /get painted\(\) \{ return !!displayed && big\.width === displayed\.w && big\.height === displayed\.h; \}/);
assert.match(large, /mkCv\(W, H, \{ alpha: false \}\);\n\s*if \(own\) \{ big\.width = W; big\.height = H; \}\n\s*g\.fillStyle = C\[isSe \? 0 : 1\]; g\.fillRect\(0, 0, W, H\);/, 'a city base is filled whole');
assert.match(large, /mkCv\(w,h,\{alpha:false\}\);/, 'and so is a regional one');
assert.match(large, /close\(\) \{\n\s*regional\?\.stop\(\); regionalBase = null;\n\s*displayed = null;/, 'closing forgets the base');
// The place search has a map of its own over the whole window. Its canvas is handed over only once it has been filled and
// drawn, never while its picture is still on the way, and only while the search is open.
const screens = readFileSync(new URL('../public/ui/screens.js', import.meta.url), 'utf8');
assert.match(screens, /if \(!picture\) return;[^]*?g\.fillStyle = '#192b3f';\n\s*g\.fillRect\(0,0,w,h\);\n\s*g\.drawImage\(cv,left,top,cv\.width\*k,cv\.height\*k\);\n[^\n]*\n\s*game\.st\.placeMap = canvas;/);
assert.equal(screens.split('game.st.placeMap').length, 2, 'set in one place, after the fill');
assert.match(readFileSync(new URL('../public/ui/screens.css', import.meta.url), 'utf8'), /#sw-srch \.atlas \{ position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; padding: 0; \}/, 'the map fills its screen');
{
  // As the loop asks: the big map closed, the search open with its map painted. Closed again, the answer is no at once.
  const place = el([0, 0, 1920, 1080], {}, body); place.tagName = 'CANVAS';
  const st = {}, R = { search: { open: true } };
  const asks = panelCover(canvas, () => [false, R.search?.open && st.placeMap], { view });
  assert.equal(asks(0), false, 'no picture of the map yet');
  st.placeMap = place;
  assert.equal(asks(1), true);
  R.search.open = false;
  assert.equal(asks(2), false);
  R.search.open = true; assert.equal(asks(3), true, 'read anew when it opens again');
  delete R.search; assert.equal(asks(4), false, 'before the search has ever been loaded');
}
const menu = readFileSync(new URL('../public/ui/menu.js', import.meta.url), 'utf8');
assert.match(menu, /const idle = D\.hidden \|\| st\.away \|\| st\.covered \|\|/, 'the frame guard does not judge frames without a picture');
assert.match(menu, /const fps = idle \|\| !gap \? 0 : 1000 \/ gap;/, 'the frame guard does not judge frames without a picture');
console.log('panel cover ok');
