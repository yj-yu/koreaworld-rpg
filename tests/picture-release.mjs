// The unpacked picture of a landmark leaves memory after its upload and comes back when three needs it again.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { card, releaseAfterUpload, releaseModelPictures } from '../public/lib/picture-release.js';

const pic = () => ({ width: 4, height: 4, closed: 0, close() { this.closed++; } });
const run = async () => { for (let i = 0; i < 3; i++) await Promise.resolve(); };
{
  const first = pic(), texture = new THREE.Texture(first), copy = texture.clone(), waits = []; let decoded = 0;
  const ready = releaseAfterUpload(texture.source, 'packed', { decode: async b => { assert.equal(b, 'packed'); decoded++; return pic(); }, later: f => waits.push(f), textures: [texture] });
  waits.shift()();
  assert.equal(first.closed, 1, 'a building that is not drawn holds no picture');
  await run(); assert.equal(decoded, 0, 'nothing is unpacked while nobody asks');
  assert.equal(ready(), false, 'it is not shown without its picture'); assert.equal(ready(), false);
  await run();
  assert.equal(decoded, 1, 'asked twice, unpacked once'); assert.equal(ready(), true);
  waits.shift()(); assert.equal(ready(), true, 'it stays while the building waits for its shader');
  const shown = texture.image; assert.equal(shown.width, 4); assert.equal(copy.image, shown, 'a copy shares it');
  assert.equal(waits.length, 1); waits.shift()(); assert.equal(shown.closed, 1);
  assert.equal(ready(), true, 'the graphics card has it now');
  const stand = copy.image;
  assert.deepEqual(stand, { width: 4, height: 4 }, 'a part drawn later shares the upload'); assert.equal(decoded, 1);
  texture.source.card.away = true; assert.equal(ready(), true, 'drawn from another copy'); texture.source.card.away = false;
  texture.dispose(); assert.equal(texture.image, null, 'its copy on the card is gone'); await run(); assert.equal(texture.image.width, 4); assert.equal(decoded, 2); waits.shift()();
  texture.source.needsUpdate = true; assert.equal(ready(), false, 'a new upload needs the picture'); await run();
  assert.equal(texture.image.width, 4); assert.equal(decoded, 3); waits.shift()();
  card.losses++; assert.equal(texture.image, null, 'the graphics context was lost'); await run();
  assert.equal(texture.image.width, 4); waits.shift()(); assert.equal(waits.length, 0);
}
{
  globalThis.ImageBitmap = class { width = 4; close() {} };
  const make = () => new THREE.Texture(new ImageBitmap());
  const a = make(), webp = make(), shared = make(), twice = make(), again = twice.clone(), uri = make(), other = new THREE.Material();
  again.colorSpace = 'srgb';
  const parser = {
    json: { textures: [{ source: 0, sampler: 0 }, { source: 1, sampler: 0 }, { source: 2, sampler: 0 }, { source: 2, sampler: 1 }, { extensions: { EXT_texture_webp: { source: 0 } } }],
      images: [{ bufferView: 5, mimeType: 'image/webp' }, { uri: 'tex/roof.webp' }, { bufferView: 6, mimeType: 'image/webp' }] },
    associations: new Map([[a, { textures: 0 }], [uri, { textures: 1 }], [webp, { textures: 4 }], [twice, { textures: 2 }], [again, { textures: 3 }], [shared, {}], [new THREE.Texture(), undefined], [other, { materials: 0 }]]),
    getDependency: async (kind, i) => { assert.deepEqual([kind, i], ['bufferView', 5]); return new ArrayBuffer(8); },
  };
  const scene = new THREE.Group();
  for (const map of [a, webp, uri, twice, again, shared]) scene.add(new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ map })));
  const surface = new EventTarget(); globalThis.__game = { renderer: { domElement: surface } };
  await releaseModelPictures(parser, scene);
  assert.deepEqual([a, webp, uri, twice, shared].map(t => !!Object.getOwnPropertyDescriptor(t.source, 'data').get), [true, true, false, false, false], 'shared files and pictures with two settings stay');
  surface.dispatchEvent(new Event('webglcontextlost'));
  const sent = a.image; // some code sends the picture while the graphics are away: it never arrives
  assert.ok(sent); assert.equal(card.losses, 2);
  surface.dispatchEvent(new Event('webglcontextrestored'));
  assert.equal(card.losses, 3); assert.equal(a.image, sent, 'the picture goes up again, not the stand-in for one on the card');
}
console.log('[PASS] Landmark pictures leave memory after upload and return when the graphics context is lost');
