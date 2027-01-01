// Compare the native C++ control layout on the common review matte.
// This draws the layout data, not an engine or a 3D scene. Only the editor's
// prepare.py review command can capture Slate with the actual 3D renderer.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const views = { pc: [1440, 900, false] };
const modes = ['city', 'lab', 'shore', 'detail', 'entry_detail'];

function controls() {
  const folder = mkdtempSync(join(tmpdir(), 'koop-panel-'));
  try {
    const exe = join(folder, process.platform === 'win32' ? 'overlay.exe' : 'overlay');
    execFileSync(process.env.CXX || 'c++', ['-O2', '-std=c++17', 'apps/unreal/BuildTools/overlay.cpp', '-o', exe]);
    const output = execFileSync(exe, ['--layout'], { encoding: 'utf8' });
    return output.trimEnd().split('\n').map(line => {
      const i = line.indexOf('"');
      const [en, mode, x, y, w, h, rgb, size, bold, center, action] = line.slice(0, i).trim().split(' ').map(Number);
      return { en, mode, x, y, w, h, rgb, size, bold, center, action, text: JSON.parse(line.slice(i)) };
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

export async function run({ page, side, url, capture }) {
  const old = side === 'before';
  const rev = new URL(url).pathname.split('/').at(-1);
  const source = 'apps/unreal/Source/KOOPWorld/KoopOverlay.h';
  if (!/^[a-f0-9]{40}$/.test(rev)) throw Error('Use an immutable tree revision');
  // New native UI has no previous view. When changing it later, use a checkout
  // of each side and supply both layout executables instead of a blank frame.
  if (old && execFileSync('git', ['ls-tree', rev, '--', source]).length)
    throw Error('Existing native controls require a real Before');
  if (!old) execFileSync('git', ['diff', '--exit-code', rev, '--', source, 'apps/unreal/BuildTools/overlay.cpp']);
  const elements = old ? [] : controls();
  for (const [mode, name] of modes.entries()) for (const en of [0, 1]) {
    await page.setContent('<!doctype html><style>body{margin:0}canvas{display:block}</style>' +
      (old ? '' : '<canvas width="1440" height="900"></canvas>'));
    if (!old) {
      const result = await page.evaluate(records => {
        const ctx = document.querySelector('canvas').getContext('2d');
        const tight = [];
        for (const { x, y, w, h, rgb, size, bold, center, action, text } of records) {
          ctx.fillStyle = '#' + rgb.toString(16).padStart(6, '0') + (rgb === 0x0a2029 ? 'ec' : 'ff');
          if (!size) {
            if (action && rgb === 0x0a2029) continue;
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, rgb === 0x0a2029 ? 16 : action ? 9 : h === 14 ? 7 : 0);
            ctx.fill();
          } else if (text) {
            ctx.font = (bold ? '700 ' : '400 ') + size + 'px "Noto Sans CJK KR", sans-serif';
            const m = ctx.measureText(text);
            const factor = Math.min(1, w / m.width, h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
            if (factor < 0.94) tight.push([text, factor.toFixed(3)]);
            ctx.save();
            ctx.translate(center ? x+w/2 : x, y+h/2);
            ctx.scale(factor, factor);
            ctx.textAlign = center ? 'center' : 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, 0, 0);
            ctx.restore();
          }
        }
        return { count: records.length, tight };
      }, elements.filter(e => e.mode === mode && e.en === en));
      if (result.count < 25 || result.tight.length) throw Error('Review text fit ' + JSON.stringify(result));
    }
    await capture(name + (en ? '_en' : ''), 'canvas', { allowMissing: old });
  }
}
