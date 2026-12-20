// Stage a shared scene without bundling an engine or an asset pack into the web game.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stageRules } from './runtime.mjs';
import { buildShareUrl } from '../../public/share/share.js';
import { resolveAsset, tiers } from './catalog.mjs';
import { simulateDay } from './bridge.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));

export function stageScene(out) {
  const scene = 'seoul_5_-8';
  const json = p => JSON.parse(readFileSync(join(root, p)));
  const input = json('tools/pc/beon.json'), metadata = json('out/pc/tiles/' + scene + '.json');
  const layout = json('out/pc-staging/layouts/' + scene + '/layout.json');
  const trees = json('out/pc/tiles/' + scene + '_trees.json');
  const light = 'models/seoul-stream-path-light-illustrative-aperture-hood';
  const entrance = 'models/villa-stair-entry';
  const catalog = json('out/pc/catalog.json');
  if (catalog.rejected.length || metadata.world !== input.world || layout.world !== input.world ||
      String(metadata.tile) !== String(layout.tile) || String(metadata.anchor) !== String(layout.anchorMetres))
    throw Error('rebuild a matching PC tile, layout and catalog');
  const save = (path, bytes) => {
    const file = join(out, 'data', path);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, bytes);
    return { path, sha256: createHash('sha256').update(bytes).digest('hex') };
  };
  const assets = {};
  // Stage the base even if an optional model is already available. Each can be removed independently.
  for (const id of new Set([light, entrance, ...layout.instances.concat(trees).map(i => i.asset)])) {
    const asset = catalog.assets[id];
    assets[id] = {};
    for (const tier of tiers) if (asset[tier]) {
      const result = resolveAsset(asset, tier);
      if (result.tier !== tier) throw Error('stale catalog for ' + id);
      const { license, credit } = asset[tier];
      assets[id][tier] = { ...save(tier + '/' + id + '.glb', result.bytes), license, credit };
    }
  }

  const tile = save(scene + '.glb', readFileSync(join(root, 'out/pc/tiles', scene + '.glb')));
  const context = save(scene + '_context.glb', readFileSync(join(root, 'out/pc/tiles', scene + '_context.glb')));
  const banks = save(scene + '_banks.glb', readFileSync(join(root, 'out/pc/tiles', scene + '_banks.glb')));
  const props = save('layout.json', JSON.stringify({ ...layout, trees }));
  // Keep two complete days playable when the local JS runtime is unavailable.
  const frames = [0, 10].map(days => simulateDay(input, metadata, days));
  stageRules(out, metadata);
  const replay = save('replay.json', JSON.stringify(frames));
  const manifest = { schema: 1, world: input.world, estimated: true, share: buildShareUrl(), metadata,
    tile, context, banks, props, replay, light, entrance, assets, tiers: [...tiers].reverse() };
  save('scene.json', JSON.stringify(manifest, null, 2));
  save('.gdignore', '');
  return manifest;
}
