import fs from 'node:fs';
import path from 'node:path';

// Only GLBs read through glb-lite. Other zone files can use a general GLTFLoader.
export function liteGeometryPaths(root, dist) {
  const meta = JSON.parse(fs.readFileSync(path.join(root, 'public/data/rooftop-props-meta.json'), 'utf8'));
  const citizens = ['child-boy','child-girl','office-f','office-m','senior-f','senior-m','worker','youth-f','youth-m'];
  // The detailed and far versions of the street props.
  const levels = Object.entries(JSON.parse(fs.readFileSync(path.join(root, 'public/data/prop-levels.json'), 'utf8')))
    .flatMap(([name, v]) => ['hi', 'far'].filter(k => v[k]).map(k => `${name}-${k}`));
  const models = new Set([...meta.files, ...levels,'seoul-bus','seoul-bus-fine','seoul-signal',
    ...['wall-ac-unit','parked-scooter'].flatMap(f => [f, f + '-hi', f + '-far']), ...citizens.map(n => 'citizens/kr-' + n)]);
  const files = [...models].map(f => 'models/' + f + '.glb');
  for (const dir of ['models/arch','zones']) {
    const base = path.join(dist, dir);
    if (!fs.existsSync(base)) continue;
    for (const f of fs.readdirSync(base)) {
      if (f.endsWith('.glb') && (dir !== 'zones' || f.startsWith('interior-'))) files.push(dir + '/' + f);
    }
  }
  return files;
}
