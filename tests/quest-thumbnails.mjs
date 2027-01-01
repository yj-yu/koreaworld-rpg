import assert from 'node:assert/strict';
import { photoThumbnail } from '../public/quests/photo-thumbnail.js';

const encode = (format, quality) => {
  assert.equal(format, 'image/jpeg');
  assert.ok(quality > 0 && quality <= 1);
  return 'data:image/jpeg;base64,...';
};
let buffer, drawn;
const context = { drawImage(...args) { drawn = args; } };
globalThis.document = {
  createElement(tag) {
    assert.equal(tag, 'canvas');
    return buffer = { getContext: () => context, toDataURL: encode };
  },
};

assert.equal(photoThumbnail(null), null);
assert.equal(photoThumbnail({ width: 0, height: 100 }), null);
const small = { width: 320, height: 180, toDataURL: encode };
assert.ok(photoThumbnail(small));
assert.equal(buffer, undefined, 'no temporary buffer for small sources');
for (const [width, height] of [[1920, 1080], [1080, 1920], [1170, 2532], [3840, 2160], [1024, 1024]]) {
  const source = { width, height, toDataURL: () => assert.fail('full-size capture') };
  assert.ok(photoThumbnail(source));
  const [input, x, y, w, h] = drawn;
  assert.equal(input, source);
  assert.equal(x, 0);
  assert.equal(y, 0);
  assert.ok(w * h <= 460800 && w <= 768 && h <= 960);
  assert.ok(Math.abs(w * height - h * width) <= Math.max(width, height), 'aspect within one pixel');
  assert.equal(buffer.width + buffer.height, 0);
}
context.drawImage = () => { throw Error('unavailable canvas'); };
assert.throws(() => photoThumbnail({ width: 1280, height: 720 }), /unavailable canvas/);
assert.equal(buffer.width + buffer.height, 0, 'release buffer even on failed capture');
console.log('Quest previews: bounded pixels, aspect ratio and canvas cleanup verified.');
