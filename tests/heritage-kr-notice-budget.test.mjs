import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { appendSite, recordText, sculpt, selectParts, LOW } from '../public/nature/kit.js';
import { bins, board as villageBoard } from '../public/countryside/village/hall.js';
import { board } from '../public/heritage-kr/board.js';
import { frame } from '../public/heritage-kr/place.js';
import * as heritage from '../public/heritage-kr/index.js';
import * as trees from '../public/heritage-kr/trees/index.js';
import { plate, wording } from '../public/heritage-kr/trees/plate.js';
import { speciesOf } from '../public/heritage-kr/trees/species.js';

function chosen(b, distance, low, cap = LOW) {
  const parts = [], use = [];
  appendSite(parts, [], 'site', b, distance, low);
  const vertices = selectParts(parts.sort((a, b) => a.d - b.d), cap, use);
  assert(vertices <= cap);
  return use.map(p => p.g);
}

test('stone inscription survives when a separate notice falls outside the detail budget', () => {
  const words = { n: 18 }, far = { n: 300 }, near = { n: 600, words: { n: 120 } };
  const site = { R: 260, F: 60, far, near, words };
  assert.deepEqual(chosen(site, 32, true), [far, words, near, near.words]);
  assert.deepEqual(chosen(site, 33, true), [far, words]);
  assert.deepEqual(chosen(site, 44, false), [far, words, near, near.words]);
  assert.deepEqual(chosen(site, 45, false), [far, near]);
  assert.deepEqual(chosen(site, 10, true, 438), [far, words]);
  assert.deepEqual(chosen(site, 10, true, 918), [far, words, near]);
  assert.deepEqual(chosen(site, 10, true, 200), []);
});

test('board-only landmarks and mixed sites route their labels independently', () => {
  const out = { words: [] };
  const inscription = ['하마비', 0, 0, 0, 1, .2, 1, .1];
  recordText(out, inscription);
  assert.equal(out.nearWords, undefined);
  const notice = ['보호수', 3, 0, 0, 1, .2, 1, .1, [.9, .9, .8], 'near'];
  recordText(out, notice);
  assert.deepEqual(out.words, [inscription]);
  assert.deepEqual(out.nearWords, [notice]);
  const near = { n: 150, words: { n: 18 } };
  const site = { R: 260, F: 60, far: { n: 0 }, near };
  assert.deepEqual(chosen(site, 10, true, 149), []);
  assert.deepEqual(chosen(site, 10, true, 168), [near, near.words]);
  assert.deepEqual(chosen(site, 40, true), []);
});

const json = file => JSON.parse(readFileSync(new URL('../public/data/heritage-kr/' + file + '.json', import.meta.url)));

test('all registered notices share the visibility of their supports on low detail', () => {
  const index = json('index');
  const stats = { monuments: 0, trees: 0, lines: 0 };
  // Exercise actual notices in isolation on level ground. A full scene may
  // omit a notice entirely when the placement search finds no open ground.
  for (const prefix of ['s', 't']) {
    const module = prefix === 's' ? heritage : trees;
    for (const key of index[prefix]) {
      const [i, j] = key.split('_').map(Number);
      for (const row of json(prefix + '_' + key)) {
        const x = i * index.tile + row[1], z = j * index.tile + row[2];
        const at = frame({ H: () => 0 }, x, z, 0, 0);
        const S = sculpt();
        const out = { words: [], text(...line) { recordText(this, line); }, solid() {} };
        if (prefix === 's') {
          const seed = Math.round(x * 7) ^ Math.round(z * 13);
          board(S, out, at, row[3], index.classes[row[4]], seed & 1023);
          stats.monuments++;
        } else {
          const site = trees.siteOf(row, x, z, key, index.classes);
          plate(S, out, at, wording(site, speciesOf(site.form, site.species)), site.seed & 1023);
          stats.trees++;
        }
        assert.equal(out.words.length, 0);
        assert(out.nearWords.length > 0 && S.tris > 0);
        stats.lines += out.nearWords.length;
        // No atlas needed for visibility: two triangles per non-space glyph.
        const n = out.nearWords.reduce((sum, [line]) => sum + 6 * line.replaceAll(' ', '').length, 0);
        const near = { n: S.tris * 3, words: { n } };
        const b = { R: module.R, F: module.FINE, far: { n: 0 }, near };
        assert.deepEqual(chosen(b, 40, true), []);
        assert.deepEqual(chosen(b, 30, true), [near, near.words]);
        assert.deepEqual(chosen(b, 40, false), [near, near.words]);
      }
    }
  }
  assert(stats.monuments > 5500 && stats.trees > 8000);
  console.log(stats);
});

test('village notice panels stay legible while recycling labels follow their bins', () => {
  const env = { H: () => 1 };
  for (const islands of [false, true]) {
    const out = { words: [], far: sculpt(), near: sculpt(), text(...line) { recordText(this, line); }, solid() {} };
    villageBoard(env, out, { x: 5, z: 0, yaw: 0 });
    bins(env, out, { x: 0, z: 0, yaw: 0, islands });
    assert.deepEqual(out.words.map(line => line[0]), ['마을 게시판']);
    assert.deepEqual(out.nearWords.map(line => line[0]), ['종이', '캔', '유리병', '플라스틱']);
  }
});
