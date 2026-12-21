import { schedulePalaceTextures } from '../src/landmarks/palace-grounds.js';
import assert from 'node:assert/strict';

const counts = new Map();
let active = 0, peak = 0;
const textureLoader = {
  load(url, done, progress, fail) {
    counts.set(url, (counts.get(url) || 0) + 1);
    peak = Math.max(peak, ++active);
    queueMicrotask(() => {
      active--;
      if (url === 'cancel') fail({name: 'AbortError'});
      else if (url === 'missing' || (url === 'pbr-3-94.webp' && counts.get(url) < 3)) fail(Error('503'));
      else done(url);
    });
  }
};
const original = textureLoader.load;
schedulePalaceTextures({textureLoader, options:{path:'models/heroes/'}});
assert.equal(textureLoader.load,original);
schedulePalaceTextures({textureLoader, options:{path:'https://example.org/koreaworld-rpg/models/khs/'}});
const get = url => new Promise((resolve,reject) => textureLoader.load(url,resolve,undefined,reject));
const names = Array.from({length:24}, (_,i) => 'image-'+i);
const recovered = 'pbr-3-94.webp';
const [images] = await Promise.all([
  Promise.all([...names,recovered].map(get)),
  assert.rejects(get('missing'),/503/),
  assert.rejects(get('cancel'),e => e.name === 'AbortError')
]);
assert.deepEqual(images,[...names,recovered]);
assert.equal(counts.get(recovered),3);
assert.equal(counts.get('cancel'),1);
assert.equal(counts.get('missing'),3);
assert.equal(peak,8);
assert.equal(active,0);
console.log('Palace WebP queue and bounded retries OK');
