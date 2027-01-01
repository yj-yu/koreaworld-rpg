// First native preview. Use the actual Godot frames, one image pixel per CSS
// pixel. A later change must supply the main build's frames as well.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

export const views = { pc: [1440, 900, false] };

export async function run({ page, side, url, capture }) {
  const folder = side === 'before' ? process.env.KOOP_PC_BEFORE : process.env.KOOP_PC_AFTER;
  if (!folder) {
    const revision = new URL(url).pathname.split('/').at(-1);
    if (side !== 'before' || !/^[a-f0-9]{40}$/.test(revision)
        || execFileSync('git', ['ls-tree', revision, '--', 'tools/pc/native']).length)
      throw Error('Set KOOP_PC_BEFORE and KOOP_PC_AFTER to the capture folders');
  }
  for (const base of ['city', 'lab', 'shore', 'detail', 'entry_detail']) {
    for (const lang of ['', '_en']) {
      const name = base + lang;
      if (folder) {
        const frame = await readFile(join(folder, name + '.png'));
        await page.setContent('<!doctype html><style>body{margin:0}img{display:block}</style><img id="native" src="data:image/png;base64,' + frame.toString('base64') + '">');
        const size = await page.locator('#native').evaluate(async img => {
          await img.decode();
          return [img.naturalWidth, img.naturalHeight];
        });
        if (size[0] !== 1440 || size[1] !== 900) throw Error('Incorrect frame size in ' + name);
      } else {
        await page.setContent('<!doctype html><body></body>');
      }
      await capture(name, '#native', { allowMissing: !folder });
    }
  }
}
