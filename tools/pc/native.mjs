import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stageScene } from './stage.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const out = join(root, 'out/pc-native');
stageScene(out);
const source = join(root, 'tools/pc/native');
cpSync(source, out, { recursive: true, filter: path => path === source || /\.(gd|tscn|godot|gdshader)$/.test(path) || path.endsWith("export_presets.cfg") });
console.log('Godot development project staged in out/pc-native');
