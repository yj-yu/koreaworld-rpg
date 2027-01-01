// Run after python3 scripts/project-atlas/render.py. No browser or network required.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import '../scripts/lib/world-static.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url));
const json = file => JSON.parse(read(file));
const hero = new Map(json('public/data/world-static.json').heroLandmarks.map(m => [m.id, m]));
const models = json('public/data/landmarks-meta.json').meta
  .map(m => m.inline ? m : { ...hero.get(m.id), ...m })
  .sort((a, b) => b.lat - a.lat || a.lon - b.lon);
assert.equal(new Set(models.map(m => m.id)).size, models.length);
// Once a procedural model becomes a GLB, its old region may disappear.
// Import only the modules that the current catalogue needs.
const restore = localLandmarkFiles();
try {
  const { heroRegionFor } = await import('../src/landmarks/index.js');
  for (const { id, glb } of models) {
    if (glb) continue;
    const load = heroRegionFor(id);
    assert.equal(typeof load, 'function', id);
    assert.equal(typeof (await load())[id], 'function', id);
  }
} finally {
  restore();
}
const translations = { ...json('public/i18n/en.json'), ...json('scripts/project-atlas/labels.json') };
const names = new Set(), duplicates = new Set();
for (const { name } of models) {
  if (names.has(name)) duplicates.add(name);
  names.add(name);
}
const script = read('public/project/atlas.js').toString();
const [, en, ko] = script.match(/const names = english \? (.+) : (.+);/);
const columns = Number(script.match(/const cols = (\d+);/)[1]);
// A PR that adds landmarks need not draw the sheet again: a PR of its own does that (scripts/generated-files.mjs --make)
// and runs this test with --fresh, which also requires the sheet to show exactly the models of the catalogue. Without --fresh the
// catalogue must be ready to be drawn (every label translated and unique), and the published sheet must be whole
// (labels, pictures, counts and version belong together), although it may be some models behind.
const fresh = process.argv.includes('--fresh');
const tiles = JSON.parse(ko).length, rows = Math.ceil(tiles / columns);
if (fresh) assert.equal(tiles, models.length, 'Publish one tile for each placed model');
for (const [english, labels] of [[true, JSON.parse(en)], [false, JSON.parse(ko)]]) {
  const translate = text => english ? translations[text] : text;
  const wanted = models.map(({ name, gu, id }) => {
    const label = translate(name) + (duplicates.has(name) ? ' (' + translate(gu) + ')' : '');
    assert.equal(typeof translate(name), 'string', 'No label for ' + id);
    if (english) assert.doesNotMatch(label, /[가-힣]|undefined/, id);
    return label;
  });
  assert.equal(new Set(wanted).size, models.length, 'Disambiguate same-name sites');
  assert.equal(labels.length, tiles, 'One label for each tile in both languages');
  assert.equal(new Set(labels).size, tiles, 'Published labels are unique');
  if (fresh) assert.deepEqual(labels, wanted);
  // Exercise the actual component, including setup order and the last partial row.
  const sheet = {
    clientWidth: columns, clientHeight: rows,
    setAttribute(k, v) { this[k] = v; },
    getBoundingClientRect() { return { left: 0, top: 0, width: columns, height: rows }; },
  };
  const parts = { '#sheet': sheet, '#sample': { style: {} }, '#mark': { style: {} },
    '#lens': { style: {}, offsetWidth: 4, offsetHeight: 4 }, strong: {} };
  const document = { documentElement: { lang: english ? 'en' : 'ko' }, currentScript: { src: 'atlas.js' } };
  class HTMLElement {
    attachShadow() { return { querySelector: sel => parts[sel] }; }
  }
  let atlas;
  const customElements = { define(tag, Component) { atlas = new Component(); atlas.connectedCallback(); } };
  runInNewContext(script, { document, HTMLElement, customElements });
  assert.equal(sheet['aria-valuetext'], labels[0]);
  const other = atlas.alternateSites();
  assert.deepEqual(Array.from(other), JSON.parse(english ? ko : en), 'Both languages must index the same tiles');
  const preview = { style: {} };
  const result = atlas.sites.indexOf(labels.at(-1));
  atlas.selectSite(result, preview);
  assert.equal(sheet['aria-valuetext'], labels.at(-1));
  assert.equal(parts['#lens'].hidden, true, 'Search should not cover the input');
  assert.match(preview.style.backgroundImage, /landmarks-full/);
  assert.equal(preview.style.backgroundPosition, (result % columns) * 100 / (columns - 1) + '% 100%');
  atlas.selectSite(null);
  assert.equal(parts['#mark'].hidden, true);
  const key = key => sheet.onkeydown({ key, preventDefault() {}, stopPropagation() {} });
  key('End');
  assert.equal(sheet['aria-valuetext'], labels.at(-1));
  key('ArrowUp');
  assert.equal(sheet['aria-valuetext'], labels.at(-1 - columns));
  const hover = i => sheet.onpointermove({ pointerType: 'mouse', clientX: i % columns + .5, clientY: Math.floor(i / columns) + .5 });
  hover(labels.length - 1);
  assert.equal(parts.strong.textContent, labels.at(-1));
  hover(labels.length);
  assert.ok(parts['#lens'].hidden, 'End of grid must not show an unrelated model');

  // At the middle of a short landscape display neither vertical direction
  // has space for the image plus its caption. Keep both the selected tile
  // and the caption visible, including on a narrower phone without a gutter.
  for (const [vw,vh,lw,lh] of [[844,390,156,203],[720,320,156,184],[568,320,156,202],[320,720,120,197]]) {
    const w = Math.min(vw-40,Math.round(.95*vh)), h = Math.round(w*rows/columns);
    const left=(vw-w)/2, top=(vh-h)/2;
    Object.assign(document.documentElement,{clientWidth:vw,clientHeight:vh});
    Object.assign(sheet,{clientWidth:w,clientHeight:h,
      getBoundingClientRect:()=>({left,top,width:w,height:h,right:left+w})});
    const lens=parts['#lens'];
    Object.assign(lens,{offsetWidth:lw,offsetHeight:lh});
    for(let y=0;y<rows-1;y++)for(const x of [0,Math.floor(columns/2),columns-1]){
      const clientX=left+(x+.5)*w/columns, clientY=top+(y+.5)*h/rows;
      sheet.onpointermove({pointerType:'mouse',clientX,clientY});
      assert.equal(sheet['aria-valuetext'],labels[y*columns+x]);
      const u=left+parseFloat(lens.style.left), v=top+parseFloat(lens.style.top);
      assert.ok(u>=0 && u+lw<=vw && v>=0 && v+lh<=vh,'Clipped caption at '+[vw,vh,x,y]);
      assert.ok(clientX<u || clientX>u+lw || clientY<v || clientY>v+lh,'Lens covers the pointer');
    }
  }

}

const version = createHash('sha256').update(script);
for (const [file, size] of [['landmarks-full', 160], ['landmarks', 60]]) {
  const image = read('public/project/img/' + file + '.webp');
  version.update(image);
  // Canvas WebP uses VP8X with a color profile or a plain VP8 frame.
  const extended = image.toString('ascii', 12, 16) === 'VP8X';
  const width = extended ? image.readUIntLE(24, 3) + 1 : image.readUInt16LE(26) & 0x3fff;
  const height = extended ? image.readUIntLE(27, 3) + 1 : image.readUInt16LE(28) & 0x3fff;
  assert.deepEqual([width, height], [columns * size, rows * size], file);
}
const stamp = version.digest('hex').slice(0, 12);
for (const file of ['index.html', 'tour.html']) {
  const html = read('public/project/' + file).toString();
  const counts = Array.from(html.matchAll(/ data-atlas-count>(\d+)/g), m => Number(m[1]));
  assert.deepEqual(counts, Array(3).fill(tiles), file);
  assert.ok(html.includes('atlas.js?v=' + stamp), 'Refresh the atlas version in ' + file);
}
console.log('Atlas verified', models.length, 'models,', columns, 'x', rows, 'tiles, EN and KO' + (tiles === models.length ? '' : `. The sheet shows ${tiles}: node scripts/generated-files.mjs --make draws it again, in a PR of its own`));
