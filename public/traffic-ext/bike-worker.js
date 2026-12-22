// Shapes a bicycle away from the main thread: started by bicycle.js, never imported.
import { bikeShape } from './bicycle.js';

onmessage = ({ data: [style, level] }) => {
  const m = bikeShape(style, level);
  postMessage([style, level, m], Object.values(m).map(a => a.buffer));
};
