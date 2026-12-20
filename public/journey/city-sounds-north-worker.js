// Temporary job for a single northern soundscape.
import { render } from './city-sounds-north.js';

self.onmessage = ({ data:{ city, keys, sr } }) => {
  const layers = Object.fromEntries(keys.map(k => [k, render(k, city, sr)]));
  self.postMessage(layers, Object.values(layers).map(layer => layer.buffer));
};
