// Exercise the same local Node runtime that staged the development project.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

const project = fileURLToPath(new URL('../../out/pc-native', import.meta.url));
if (!existsSync(project + '/data/scene.json')) throw Error('run npm run pc:native first');
const verify = process.argv.includes('--verify');
if (verify) {
  const fromPC = file => fileURLToPath(new URL(file, import.meta.url));
  const test = spawnSync(process.env.GODOT || 'godot', [
    '--headless', '--path', fromPC('./native'), '--script', fromPC('./world/test-editor-input.gd'),
  ], { encoding: 'utf8', timeout: 30000 });
  process.stdout.write(test.stdout || '');
  process.stderr.write(test.stderr || '');
  if (test.error || test.status !== 0 || !test.stdout.includes('Verified raw and packed KWM1 and KWT1') ||
      /SCRIPT ERROR|^ERROR:/m.test(test.stderr))
    throw test.error || Error('Godot editor input validation incomplete');
}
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
