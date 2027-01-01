import { paintStreets } from './map-ink.js';

const g = new OffscreenCanvas(1, 1).getContext('2d');
self.onmessage = ({ data }) => {
  paintStreets(g, data);
  const image = g.canvas.transferToImageBitmap();
  self.postMessage(image, [image]);
};
