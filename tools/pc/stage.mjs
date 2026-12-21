// Stage a shared scene without bundling an engine or an asset pack into the web game.
import { mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { checkShore } from './stone.mjs';
import { fromEditor } from './layout.mjs';
import { stageRules } from './runtime.mjs';
import { writeChanged } from './mesh-cache.mjs';
import { buildShareUrl } from '../../public/share/share.js';
import { resolveAsset, tiers } from './catalog.mjs';
import { simulateDay } from './bridge.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));

export function stageScene(out, extraIds = []) {
  const scene = 'seoul_5_-8';
  const json = p => JSON.parse(readFileSync(join(root, p)));
  const input = json('tools/pc/beon.json'), metadata = json('out/pc/tiles/' + scene + '.json');
  const layout = json('out/pc-staging/layouts/' + scene + '/layout.json');
  const trees = json('out/pc/tiles/' + scene + '_trees.json');
  const light = 'models/seoul-stream-path-light-illustrative-aperture-hood';
  const entrance = 'models/villa-stair-entry';
  const catalog = json('out/pc/catalog.json');
  // Check the current bake revision and transforms with the editor's own rules.
  fromEditor(json('public/chunks/bake_5_-8.json'), 5, -8, layout);
  if (catalog.schema !== 1 || catalog.rejected.length || metadata.world !== input.world ||
      metadata.units !== 'm' || !isDeepStrictEqual(metadata.axes, ['east', 'up', 'south']) ||
      !isDeepStrictEqual(metadata.origin, json('public/chunks/manifest.json').origin) ||
      !isDeepStrictEqual(metadata.tile, layout.tile) || !isDeepStrictEqual(metadata.anchor, layout.anchorMetres))
    throw Error('rebuild a matching PC tile, layout and catalog');
  // Validate the scene and both fallback days before replacing any playable files.
  checkShore(metadata.shore, true);
  const frames = [0, 10].map(days => simulateDay(input, metadata, days));
  const save = (path, bytes) => {
    const file = join(out, 'data', path);
    mkdirSync(join(file, '..'), { recursive: true });
    writeChanged(file, bytes);
    return { path, sha256: createHash('sha256').update(bytes).digest('hex') };
  };
  const assets = {};
  // Stage the base even if an optional model is already available. Each can be removed independently.
  for (const id of new Set([light, entrance, ...layout.instances.concat(trees).map(i => i.asset), ...extraIds])) {
    const asset = catalog.assets[id];
    if (!asset?.base) throw Error('missing base model ' + id);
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
  stageRules(out, metadata);
  const replay = save('replay.json', JSON.stringify(frames));
  const manifest = { schema: 1, world: input.world, estimated: true, share: buildShareUrl(), metadata,
    tile, context, banks, props, replay, light, entrance, assets, tiers: [...tiers].reverse() };
  save('scene.json', JSON.stringify(manifest, null, 2));
  save('.gdignore', '');
  return manifest;
}
