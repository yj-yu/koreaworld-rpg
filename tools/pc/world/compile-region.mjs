// Runs only in an isolated Node worker. Follow real imports, including
// optional fetch providers, without scanning every JS file in the game.
import { registerHooks } from 'node:module';
import { observe } from './build-inputs.mjs';
const hook=registerHooks({
  load(url,context,next) {
    if (url.startsWith('file:')) observe(url);
    return next(url,context);
  }
});
try { await import('../tile.mjs'); }
finally { hook.deregister(); }
