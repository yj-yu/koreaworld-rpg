// Pictures made of small cells that change one at a time, such as the street name signs. The game writes the changed
// cell into the WebGL texture. Here the cell is a small canvas texture, copied into its place between two frames.
import { CanvasTexture, Vector2 } from 'three/webgpu';

const waiting = new Set(), PER_FRAME = 3;
// queue holds what to draw, by cell. paint(context, cell, value) draws one at the origin of the context.
// Returns the call that asks for the cells still in the queue.
export function cellPicture(texture, queue, width, height, columns, paint) {
  let cell = null, first = true;
  const at = new Vector2(), rows = texture.image.height / height;
  const job = renderer => {
    if (!cell) {
      cell = new CanvasTexture(Object.assign(document.createElement('canvas'), { width, height }));
      cell.colorSpace = texture.colorSpace; cell.generateMipmaps = false;
    }
    const context = cell.image.getContext('2d');
    let left = first ? queue.size : Math.min(PER_FRAME, queue.size);
    first = false;
    for (const [n, value] of queue) {
      if (left-- <= 0) break;
      queue.delete(n);
      context.setTransform(1, 0, 0, 1, 0, 0);
      paint(context, n, value);
      cell.needsUpdate = true;
      // The first row in memory is the bottom of the picture.
      at.set(n % columns * width, (rows - 1 - Math.floor(n / columns)) * height);
      texture.generateMipmaps = left <= 0 || !queue.size; // once, after the last one
      renderer.copyTextureToTexture(cell, texture, null, at);
    }
    texture.generateMipmaps = true;
  };
  return () => { if (queue.size) waiting.add(job); };
}
export function paintCells(renderer) {
  for (const job of waiting) { waiting.delete(job); job(renderer); }
}
