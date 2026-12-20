// Exercise the same local Node runtime that staged the development project.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

const project = fileURLToPath(new URL('../../out/pc-native', import.meta.url));
if (!existsSync(project + '/data/scene.json')) throw Error('run npm run pc:native first');
const verify = process.argv.includes('--verify');
const args = ['--path', project];
if (verify) args.push('--headless', '--quit-after', '100', '--', '--verify', '--require-simulation');
const result = spawnSync(process.env.GODOT || 'godot', args, {
  env: { ...process.env, KOOP_NODE: process.execPath }, stdio: verify ? 'pipe' : 'inherit', encoding: 'utf8', timeout: verify ? 120000 : undefined,
});
if (verify) {
  process.stdout.write(result.stdout || '');
  process.stderr.write(result.stderr || '');
  if (!result.error && (!result.stdout?.includes('Verified local day and policy change') ||
      !result.stdout.includes('Verified web throw rule') || !result.stdout.includes(' placements, ') || /SCRIPT ERROR|^ERROR:/m.test(result.stderr)))
    throw Error('native validation incomplete');
}
if (result.error || result.status !== 0) throw result.error || Error('Godot exited with ' + result.status);
