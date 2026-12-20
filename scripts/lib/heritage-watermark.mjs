// Restore the project credit after a generator rewrites a registered asset.
// A Blender preview outside public/ never changes the shipped registry.
import fs from 'node:fs';
import path from 'node:path';
import { buildRegistryEntry, watermarkFile } from '../watermark-assets.mjs';
import { DEFAULT_REGISTRY_REL, WATERMARK_LICENSE } from './glb-watermark.mjs';

const root = path.resolve(import.meta.dirname, '../..');

export function markHeritageGlb(id, file) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Invalid heritage id');
  const rel = 'models/heroes/' + id + '.glb';
  const registryFile = path.join(root, DEFAULT_REGISTRY_REL);
  const registry = JSON.parse(fs.readFileSync(registryFile, 'utf8'));
  const index = registry.assets.findIndex(a => a.path === rel && a.license === WATERMARK_LICENSE);
  if (index < 0) throw new Error('Expected a registered KO-OP hero: ' + rel);
  const manifest = path.join(root, 'contributions/assets', id + '.json');
  if (fs.existsSync(manifest)) {
    const doc = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    if (doc.ownWork !== true || doc.license !== WATERMARK_LICENSE || !doc.files.includes(rel))
      throw new Error('Mismatched asset licence: ' + rel);
  }
  const output = path.resolve(file);
  const real = fs.realpathSync(output);
  const publicDir = fs.realpathSync(path.join(root, 'public'));
  const live = real === path.join(publicDir, rel);
  if (fs.lstatSync(output).isSymbolicLink() || (!live && real.startsWith(publicDir + path.sep)))
    throw new Error('Expected the named hero or a preview outside public');
  const result = watermarkFile(output, { relPublicPath: rel });
  if (result.skipped) throw new Error('Excluded hero: ' + rel);
  if (live) {
    const entry = buildRegistryEntry(result);
    if (JSON.stringify(registry.assets[index]) !== JSON.stringify(entry)) {
      registry.assets[index] = entry;
      fs.writeFileSync(registryFile, JSON.stringify(registry, null, 2) + '\n');
    }
  }
  return result.bytes;
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  markHeritageGlb(process.argv[2], process.argv[3]);
}
