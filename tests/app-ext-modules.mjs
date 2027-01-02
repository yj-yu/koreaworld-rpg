// 번들 밖으로 옮긴 큰 기능(public/app-ext: 구역 로더 zones, 날씨 weather, 차량,항공 플릿 fleet + fleet-aircraft,fleet-damage,fleet-wheels; 번들 줄이기 2026-12-13).
// 게임은 src/lazy-entry.js 가 URL로 불러 make(APP_DEPS[n]()) 을 부르고, src/weather.js, src/zones.js, src/fleet/index.js 는 node 용으로 같은 make 를 불러 같은 이름을 내보냄.
// 확인: (1) src 파일이 옮기기 전과 같은 이름을 내보냄, (2) 공개 모듈이 __lib 에서 꺼내는 이름을 lazy-entry APP_DEPS 가 모두 넘기고, 같은 이름은 src 파일과 같은 곳에서 가져옴,
// (3) 게임 쪽(src)에서 옮긴 파일을 정적으로 가져오는 곳이 없음(번들에 다시 들어가지 않게), (4) 공개 모듈은 서로만 가져옴(번들 경로 없음)
// Run: node tests/app-ext-modules.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rd = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const MODS = { zones: 'src/zones.js', weather: 'src/weather.js', fleet: 'src/fleet/index.js' };
// 옮기기 전 내보내던 이름(origin/main 0b9a7e924 기준)
const BEFORE = {
  zones: ['createZoneManager'],
  weather: ['DUST_BAD', 'WEATHER_LABELS', 'WEATHER_MODES', 'createWeatherSystem', 'dustBad', 'liveMode', 'liveTempAt', 'normalTempC'],
  fleet: ['FLEET_ORDER', 'FleetSpecs', 'createFleetManager', 'loadFleetFull', 'loadFleetPack', 'setFleetSpecs'],
};

// 1. 같은 이름(실제로 불러 봄: 공개 모듈의 make 가 node 에서도 돌아감)
globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {} }), body: { appendChild() {} }, head: { appendChild() {} } };
for (const [n, p] of Object.entries(MODS)) {
  const m = await import('../' + p);
  assert.deepEqual(Object.keys(m).sort(), BEFORE[n], n + ' exports');
  for (const k of BEFORE[n]) assert.ok(m[k] !== undefined, `${n}.${k} defined`);
}
const W = await import('../src/weather.js');
assert.deepEqual(W.WEATHER_MODES, ['clear', 'haze', 'rain', 'snow', 'wind']); assert.equal(W.dustBad({ pm25: 40 }), true);

// 2. 의존성: 공개 모듈이 꺼내는 이름 = lazy-entry APP_DEPS 의 이름(fleet 은 aircraft,damage 몫까지)
const le = rd('src/lazy-entry.js');
const appDeps = n => { const m = le.match(new RegExp(`^  ${n}: \\(\\) => \\(\\{ ([^}]+) \\}\\),?$`, 'm')); assert.ok(m, 'APP_DEPS.' + n); return new Set(m[1].split(',').map(s => s.trim().split(':')[0].trim())); };
const libNames = f => { const m = rd(f).match(/^const \{ ([^}]+) \} = __lib;$/m); return m ? m[1].split(',').map(s => s.trim().split(':')[0].trim()) : []; };
const need = { zones: libNames('public/app-ext/zones.js'), weather: libNames('public/app-ext/weather.js'),
  fleet: [...libNames('public/app-ext/fleet.js'), ...libNames('public/app-ext/fleet-aircraft.js'), ...libNames('public/app-ext/fleet-damage.js')] };
for (const n of Object.keys(MODS)) {
  const have = appDeps(n);
  for (const k of need[n]) assert.ok(have.has(k), `lazy-entry APP_DEPS.${n} gives ${k}`);
  // src 파일도 같은 이름을 넘김
  const shim = rd(MODS[n]).match(/make\(\{ ([^}]+) \}\)/)[1].split(',').map(s => s.trim().split(':')[0].trim());
  for (const k of need[n]) assert.ok(shim.includes(k), `${MODS[n]} gives ${k}`);
}
// 같은 이름은 같은 곳에서: lazy-entry 의 heightAt 은 streamer.js 것(createLazy 안의 heightAt 이 아님)
assert.ok(le.includes('heightAt as sHeightAt') && le.includes('heightAt: sHeightAt, sampleTri, assetUrl, bounds, nightUniform'));
assert.ok(/import \{[^}]*\bassetUrl\b[^}]*\} from '\.\/streamer\.js'/.test(le) && rd('src/zones.js').includes("import { heightAt, sampleTri, assetUrl, bounds, nightUniform } from './streamer.js';"));
// APP_DEPS 는 모듈 범위(createLazy 밖)
assert.ok(le.indexOf('const APP_DEPS') < le.indexOf('export function createLazy'));

// 3. 게임 쪽에서 옮긴 파일을 가져오지 않음
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
const moved = new Set([...Object.values(MODS), 'src/fleet/aircraft.js', 'src/fleet/damage.js', 'src/fleet/wheels.js', 'src/han-river-build.js', 'src/han-parts.js',
  'src/civic-props.js', 'src/street-poles.js', 'src/alley-pots.js']);
for (const f of walk('src').filter(f => f.endsWith('.js'))) {
  if (Object.values(MODS).includes(f)) continue;
  for (const [, spec] of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import\()\s*'(\.{1,2}\/[^']+)'/g)) {
    const to = new URL(spec, new URL('file:///' + f)).pathname.slice(1);
    assert.ok(!moved.has(to), `${f} imports ${to}`);
  }
}
for (const f of ['src/fleet/aircraft.js', 'src/fleet/damage.js', 'src/fleet/wheels.js']) assert.ok(!fs.existsSync(f), f + ' moved');

// The atlas URL must stay visible to the public-module versioner. Its code
// belongs to the explicit search action, including after a cancelled load.
{
  const search = rd('public/app-ext/search.js');
  assert.match(search, /async function openTrails\(button\)[\s\S]*?new URL\('\.\.\/trails\/atlas\.js', import\.meta\.url\);\s+const \{ mount \} = await import\(url\.href\)/);
  assert.equal(search.split('../trails/atlas.js').length, 2);
  const { default: make } = await import('../public/app-ext/search.js');
  const before = globalThis.document;
  const tabs = 'root,input,list,cur,nv,kk,tab';
  const nodes = new Map();
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, { dataset: { f: '' }, value: '', textContent: '', focus() {} });
    return nodes.get(id);
  };
  const notices = [];
  globalThis.document = { getElementById: get, exitPointerLock() {}, documentElement: { lang: 'en' } };
  try {
    const { createSearchManager } = make({
      getSh: () => ({ ui: { srch: { ids: tabs } } }), ldJ: () => [],
      QUICK_JUMPS: [], KOREA_QUICK_JUMPS: [], NORTH_JUMPS: [],
      parseExternalMapInput: () => null, rankSearchMatch: () => null,
    });
    const manager = createSearchManager({
      manifest: { origin: { lat: 37, lon: 127, kx: 90000, kz: 111000 }, zones: [] },
      map: { pool: [], ext: () => ['', ''] }, bridges: [], st: { pos: { x: 0, z: 0 } },
      onToast: text => notices.push(text),
    });
    const root = get('sw-root'), list = get('sw-list');
    const click = button => root.onclick({ target: { closest: () => button } });
    manager.openModal('', () => {});
    assert.doesNotMatch(list.innerHTML, /data-trails/);
    manager.openModal('');
    assert.match(list.innerHTML, /data-trails=.*Walking and cycling routes/);
    click({ dataset: { t: 's' } });
    assert.doesNotMatch(list.innerHTML, /data-trails/);
    click({ dataset: { t: 'p' } });
    assert.match(list.innerHTML, /data-trails=/);
    const button = { dataset: { trails: 'open' } };
    const pending = click(button);
    assert.equal(button.disabled, true);
    manager.close();
    manager.openModal('');
    await pending;
    assert.equal(manager.open, true);
    assert.deepEqual(notices, []);
    // The minimal document cannot mount a real panel. Failure must keep
    // the modal usable and make the originating action available again.
    await click(button);
    assert.equal(button.disabled, false);
    assert.match(button.textContent, /Retry/);
    assert.equal(notices.length, 1);
    assert.equal(manager.open, true);
    manager.close();
  } finally {
    globalThis.document = before;
  }
}

// 4. 공개 모듈은 서로만 가져옴
for (const f of walk('public/app-ext')) {
  const imps = [...rd(f).matchAll(/^import .* from '([^']+)';$/gm)].map(m => m[1]);
  const staticCount = imps.length;
  // Public JS is loaded as-is. The browser has no import map for npm
  // packages, even inside a function that boots only near a campus.
  for (const [, spec] of rd(f).matchAll(/\bimport\s*\(\s*['"`]([^'"`]+)['"`]/g)) imps.push(spec);
  if (f === 'public/app-ext/fleet.js') {
    // The shared garage lives outside the bundle and loads its public preview on demand.
    assert.deepEqual(imps, ['../airports/flight-view.js', '../ui/transport.js', '../life/own.js', './fleet-boarding.js', './fleet-light.js', './fleet-thrust.js', './car-dents.js', './fleet-drive.js', './drive-view.js', './tyre-marks.js', './glass-bits.js', './scooter-scars.js', '../sfx/sfx-core.js', './fleet-aircraft.js', './fleet-damage.js', '../traffic-ext/vehicle-wear.js', '../traffic-ext/humps.js', './kerb-ride.js', './fleet-contacts.js', './fleet-boat.js']);
    for (const p of imps) assert.ok(fs.existsSync(new URL('../public/app-ext/' + p, import.meta.url)));
    assert.equal(typeof (await import('../public/ui/transport.js')).garagePicker, 'function');
    assert.match(rd('public/ui/transport.js'), /import\('\.\/turntable\.js'\)/);
    assert.ok(fs.existsSync(new URL('../public/ui/turntable.js', import.meta.url)));
  } else if (f === 'public/app-ext/shore-edits.js') {
    assert.deepEqual(imps, ['../coast/jangsa-lane.js']);
  } else if (f === 'public/app-ext/street-ao.js') {
    // Keep the desktop lighting helpers local to the public renderer.
    assert.deepEqual(imps, ['./meadow.js', './cinematic-glow.js', './skyline-light.js', './temporal-light.js', './rush-blur.js']);
    assert.equal(typeof (await import('../public/app-ext/meadow.js')).createMeadow, 'function');
    assert.equal(typeof (await import('../public/app-ext/temporal-light.js')).createTemporal, 'function');
    assert.equal(typeof (await import('../public/app-ext/cinematic-glow.js')).createGlow, 'function');
    assert.equal(typeof (await import('../public/app-ext/skyline-light.js')).createCityLight, 'function');
  } else if (f === 'public/app-ext/skyline-light.js') {
    // Large pictures go to the graphics card in strips, as the ground scans do.
    assert.deepEqual(imps, ['../lib/picture-strips.js']);
    assert.equal(typeof (await import('../public/lib/picture-strips.js')).sendInStrips, 'function');
  } else if (f === 'public/app-ext/far-shadow.js') {
    // City-wide shade and lamp light patch the same shader text.
    assert.deepEqual(imps, ['./street-glow.js', './lm-shadow.js', './deck-shade.js', './still-shadow.js', './cloud-shade.js']);
    assert.equal(typeof (await import('../public/app-ext/street-glow.js')).createStreetGlow, 'function');
    assert.equal(typeof (await import('../public/app-ext/cloud-shade.js')).createCloudShade, 'function');
  } else if (f === 'public/app-ext/shade-eye.js') {
    // The exposure lift in building shade tests the ground with the outlines of the Low quality shade.
    assert.deepEqual(imps, ['./block-shade.js']);
    assert.equal(typeof (await import('../public/app-ext/shade-eye.js')).start, 'function');
  } else if (f === 'public/app-ext/street-glow.js') {
    // By day the lamp map's place in the shader carries the shade of buildings. A phone that turns the sun's shadow on fetches the kept shadow.
    assert.deepEqual(imps, ['./block-shade.js', './still-shadow.js', './deck-shade.js']);
  } else if (f === 'public/app-ext/fleet-aircraft.js') {
    // The baked aircraft shapes, the cockpit instruments and the hull contact points are public siblings.
    assert.deepEqual(imps, ['./craft-pack.js', './fleet-contacts.js', './flight-panel.js', './small-cockpit.js']);
    assert.equal(typeof (await import('../public/app-ext/fleet-contacts.js')).createContacts, 'function');
    assert.equal(typeof (await import('../public/app-ext/craft-pack.js')).loadCraft, 'function');
  } else if (f === 'public/app-ext/pyongyang.js') {
    assert.deepEqual(imps, ['../props-ext/view-cull.js', '../npc/instance-uploads.js']);
  } else if (f === 'public/app-ext/fleet-boat.js') {
    // The drivable fishing boat uses the moored boats' models and outlines.
    assert.deepEqual(imps, ['../traffic-ext/boat-cabins.js', '../traffic-ext/boat-geometry.js', '../traffic-ext/moving-solids.js', '../npc/instance-uploads.js', '../traffic-ext/boat-details.js', '../npc/role-people.js', '../npc/citizen-double.js', '../traffic-ext/cycle-rider.js']);
  } else if (f === 'public/app-ext/flight-fx.js') {
    // Effects of moving craft, the pose and camera of suit flight, and the draw order of the ground seen from high up.
    assert.deepEqual(imps, ['./vehicle-fx.js', './flight-feel.js', './ground-order.js']);
  } else if (f === 'public/app-ext/large-map.js') {
    // The painter of the Seoul picture, also fetched only with the large map.
    assert.deepEqual(imps, ['./seoul-atlas.js']);
  } else if (f === 'public/app-ext/campus-draw.js') {
    // Sends its shapes to the graphics card in slices, the way the shadow batch does.
    assert.deepEqual(imps, ['./lm-shadow.js']);
  } else if (f === 'public/app-ext/temporal-light.js') {
    // Fast flight blurs the finished picture the same way with and without the history.
    assert.deepEqual(imps, ['./rush-blur.js']);
  } else if (f === 'public/app-ext/north-sariwon-ink.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-nampho-workbench.js') {
    assert.deepEqual(imps, ['./north-nampho-day.js', './north-display-kit.js', './north-pedestrian.js', './north-arm-poses.js', './north-moorings.js', './north-nampho-wheel.js']);
  } else if (f === 'public/app-ext/north-nampho-wheel.js') {
    assert.deepEqual(imps, ['./north-utility-bike.js']);
  } else if (f === 'public/app-ext/north-nampho-day.js') {
    assert.deepEqual(imps, ['./north-display-kit.js']);
  } else if (f === 'public/app-ext/north-nampho-visitor.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-nampho-day.js', './north-moorings.js', './north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-nampho-stand.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-moorings.js', './north-arm-poses.js', './north-nampho-day.js', './north-nampho-awning.js', './north-nampho-visitor.js', './north-nampho-counter.js']);
  } else if (f === 'public/app-ext/north-nampho-awning.js') {
    assert.deepEqual(imps, ['./north-nampho-day.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-nampho-counter.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-sariwon-counter.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-sariwon-ink.js']);
  } else if (f === 'public/app-ext/north-sariwon-people.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-sariwon-cook.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js', './north-sariwon-people.js', './north-sariwon-counter.js']);
  } else if (f === 'public/app-ext/north-sariwon-street.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-sariwon-ink.js', './north-sariwon-counter.js', './north-sariwon-janggi.js', './north-sariwon-cook.js']);
  } else if (f === 'public/app-ext/north-sariwon-janggi.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js', './north-pedestrian.js', './north-sariwon-people.js', './north-sariwon-ink.js']);
  } else if (f === 'public/app-ext/north-sinpho-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sinpho-boat.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-sinpho-shore.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-sinpho-paint.js']);
  } else if (f === 'public/app-ext/north-sinpho-piers.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-sinpho-paint.js']);
  } else if (f === 'public/app-ext/north-sinpho-lines.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-sinpho.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-sinpho-piers.js', './north-sinpho-boat.js', './north-sinpho-lines.js', './north-sinpho-shore.js', './north-sinpho-workers.js', './north-sinpho-paint.js']);
  } else if (f === 'public/app-ext/north-sinpho-workers.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-pedestrian.js', './north-moorings.js', './north-sinpho-paint.js', './north-sinpho-piers.js']);
  } else if (f === 'public/app-ext/north-hotel-guide.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-map-letters.js']);
    assert.equal(typeof (await import('../public/app-ext/north-map-letters.js')).caption, 'function');
  } else if (f === 'public/app-ext/north-tanchon-platform.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-tanchon-paint.js', './north-tanchon-aprons.js', './north-tanchon-clock.js', './north-tanchon-passenger.js', './north-tanchon-yard.js']);
  } else if (f === 'public/app-ext/north-tanchon-clock.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-tanchon-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-tanchon-yard.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-tanchon-paint.js']);
  } else if (f === 'public/app-ext/north-tanchon-aprons.js') {
    assert.deepEqual(imps, ['./north-tanchon-paint.js']);
  } else if (f === 'public/app-ext/north-tanchon-passenger.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-kimchaek-kit.js', './north-arm-poses.js', './north-pedestrian.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-haean-wheels.js') {
    assert.deepEqual(imps, ['./north-haean-tube.js']);
  } else if (f === 'public/app-ext/north-haean-shade.js') {
    assert.deepEqual(imps, ['./north-haean-grass.js']);
  } else if (f === 'public/app-ext/north-haean-sheet.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-haean-tube.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-haean-notes.js') {
    assert.deepEqual(imps, ['./north-haean-sheet.js', './north-haean-tube.js']);
  } else if (f === 'public/app-ext/north-haean-swings.js') {
    assert.deepEqual(imps, ['./north-haean-tube.js']);
  } else if (f === 'public/app-ext/north-haean-grass.js') {
    assert.deepEqual(imps, ['./north-haean-sheet.js']);
  } else if (f === 'public/app-ext/north-haean-play.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-haean-sheet.js', './north-haean-wheels.js', './north-haean-shade.js', './north-haean-notes.js', './north-haean-swings.js', './north-haean-grass.js']);
  } else if (f === 'public/app-ext/north-onsong-post.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-onsong-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-onsong-row.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-onsong.js') {
    assert.deepEqual(imps, ['./north-onsong-cable.js', './north-display-kit.js', './north-onsong-row.js', './north-onsong-post.js', './north-onsong-paint.js']);
  } else if (f === 'public/app-ext/north-onsong-cable.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chongjin-track.js') {
    // Shore levels and sand must both follow the same course.
    assert.deepEqual(imps, ['./north-display-kit.js', './north-chongjin-lakebed.js']);
    assert.equal(typeof (await import('../public/app-ext/north-chongjin-lakebed.js')).circuit, 'function');
  } else if (f === 'public/app-ext/north-taechon-row.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-taechon-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-taechon-row.js', './north-taechon-gallery.js']);
  } else if (f === 'public/app-ext/north-taechon-gallery.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-taechon-street.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-kowon-leaves.js', './north-taechon-row.js', './north-taechon-doors.js', './north-taechon-beds.js', './north-taechon-trees.js', './north-taechon-paint.js']);
  } else if (f === 'public/app-ext/north-taechon-doors.js') {
    assert.deepEqual(imps, ['./north-taechon-cases.js', './north-taechon-row.js', './north-taechon-paint.js']);
  } else if (f === 'public/app-ext/north-taechon-beds.js') {
    assert.deepEqual(imps, ['./north-taechon-paint.js', './north-taechon-lamps.js']);
  } else if (f === 'public/app-ext/north-taechon-trees.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-taechon-paint.js']);
  } else if (f === 'public/app-ext/north-taechon-lamps.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-taechon-paint.js']);
  } else if (f === 'public/app-ext/north-taechon-paint.js') {
    assert.deepEqual(imps, ['./north-kowon-leaves.js']);
  } else if (f === 'public/app-ext/north-taechon-cases.js') {
    assert.deepEqual(imps, ['./north-taechon-dresses.js', './north-taechon-paint.js']);
  } else if (f === 'public/app-ext/north-taechon-dresses.js') {
    assert.deepEqual(imps, ['./north-taechon-paint.js']);
  } else if (f === 'public/app-ext/north-taechong-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-taechong-house.js') {
    assert.deepEqual(imps, ['./north-taechong-paint.js']);
  } else if (f === 'public/app-ext/north-taechong-yard.js') {
    assert.deepEqual(imps, ['./north-taechong-paint.js']);
  } else if (f === 'public/app-ext/north-taechong.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-taechong-paint.js', './north-taechong-house.js', './north-taechong-yard.js', './north-taechong-lights.js']);
  } else if (f === 'public/app-ext/north-taechong-lights.js') {
    assert.deepEqual(imps, ['./north-taechong-paint.js']);
  } else if (f === 'public/app-ext/north-hwado.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-hwado-paint.js', './north-hwado-beds.js', './north-hwado-shore.js', './north-hwado-stores.js', './north-hwado-mirror.js', './north-hwado-raker.js', './north-hwado-cycle.js', './north-hwado-flumes.js']);
  } else if (f === 'public/app-ext/north-hwado-flumes.js') {
    assert.deepEqual(imps, ['./north-hwado-paint.js']);
  } else if (f === 'public/app-ext/north-hwado-stores.js') {
    assert.deepEqual(imps, ['./north-hwado-paint.js', './north-hwado-load.js', './north-hwado-barrow.js']);
  } else if (f === 'public/app-ext/north-hwado-beds.js') {
    assert.deepEqual(imps, ['./north-hwado-paint.js']);
  } else if (f === 'public/app-ext/north-hwado-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hwado-raker.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-hwado-person.js']);
  } else if (f === 'public/app-ext/north-hwado-person.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-hwado-cycle.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-hwado-paint.js']);
  } else if (f === 'public/app-ext/north-hwado-mirror.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hwado-load.js') {
    assert.deepEqual(imps, ['./north-hwado-paint.js']);
  } else if (f === 'public/app-ext/north-hwado-barrow.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-hwado-paint.js']);
  } else if (f === 'public/app-ext/north-hwado-shore.js') {
    assert.deepEqual(imps, ['./north-hwado-paint.js']);
  } else if (f === 'public/app-ext/north-huichon-form.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-huichon.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-huichon-form.js']);
  } else if (f === 'public/app-ext/north-huichon-street.js') {
    assert.deepEqual(imps, ['./north-huichon-form.js', './north-display-kit.js', './north-huichon-trim.js', './north-huichon-court.js', './north-huichon-paint.js']);
  } else if (f === 'public/app-ext/north-huichon-trim.js') {
    assert.deepEqual(imps, ['./north-huichon-form.js', './north-huichon-paint.js']);
  } else if (f === 'public/app-ext/north-huichon-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-huichon-court.js') {
    assert.deepEqual(imps, ['./north-huichon-form.js', './north-huichon-paint.js']);
  } else if (f === 'public/app-ext/north-namyang.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-moorings.js', './north-namyang-geese.js']);
  } else if (f === 'public/app-ext/north-chongsan.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-chongsan-line.js', './north-pedestrian.js',
      './north-arm-poses.js', './north-sinuiju-kit.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-chongsan-homes.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-chongsan-line.js']);
    assert.equal(typeof (await import('../' + f)).default, 'function');
  } else if (f === 'public/app-ext/north-namyang-geese.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-songhak-walls.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-songhak.js']);
    assert.equal(typeof (await import('../public/app-ext/north-songhak.js')).trim, 'function');
  } else if (f === 'public/app-ext/north-sinanju-square.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-sinanju-traveller.js', './north-moorings.js', './north-sinanju-luggage.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-sinanju-luggage.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-sinanju-traveller.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-kimchaek-kit.js', './north-arm-poses.js', './north-pedestrian.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-hyesan-fans-square.js') {
    assert.deepEqual(imps, ['./north-hyesan-fans-company.js', './north-hyesan-fans-paving.js', './north-display-kit.js', './north-park-kit.js']);
  } else if (f === 'public/app-ext/north-hyesan-fans-company.js') {
    assert.deepEqual(imps, ['./north-hyesan-fans-case.js', './north-hyesan-fans-sit.js', './north-hyesan-fans-stitch.js', './north-hyesan-fans-paving.js', './north-display-kit.js', './north-pedestrian.js', './north-arm-poses.js', './north-hyesan-fans-skirt.js', './north-hyesan-fans-top.js', './north-hyesan-fans-fold.js', './north-hyesan-fans-silk.js', './north-hyesan-fans-fit.js', './north-hyesan-fans-dance.js']);
  } else if (f === 'public/app-ext/north-hyesan-fans-skirt.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-hyesan-fans-top.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-hyesan-fans-fold.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hyesan-fans-fit.js') {
    assert.deepEqual(imps, ['./north-rigid-skin.js', './north-hyesan-fans-fold.js', './north-hyesan-fans-silk.js']);
  } else if (f === 'public/app-ext/north-hyesan-fans-dance.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-hyesan-fans-fold.js', './north-hyesan-fans-silk.js']);
  } else if (f === 'public/app-ext/north-hyesan-fans-silk.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hyesan-fans-paving.js') {
    assert.deepEqual(imps, ['./north-display-kit.js']);
  } else if (f === 'public/app-ext/north-hyesan-fans-stitch.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hyesan-fans-sit.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-pedestrian.js', './north-hyesan-fans-skirt.js']);
  } else if (f === 'public/app-ext/north-hyesan-fans-case.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-kimchaek-kit.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-moorings.js', './north-arm-poses.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-sinhung-form.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sinhung.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-sinhung-form.js']);
  } else if (f === 'public/app-ext/north-sinhung-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sinhung-joinery.js') {
    assert.deepEqual(imps, ['./north-sinhung-form.js', './north-sinhung-paint.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-sinhung-garden.js') {
    assert.deepEqual(imps, ['./north-sinhung-form.js', './north-sinhung-paint.js']);
  } else if (f === 'public/app-ext/north-kaesong-kernels.js') {
    assert.deepEqual(imps, ['./north-kaesong-verge.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-kaesong-mat.js') {
    assert.deepEqual(imps, ['./north-kaesong-kernels.js']);
  } else if (f === 'public/app-ext/north-kaesong-ears.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-display-kit.js', './north-kaesong-kernels.js', './north-kaesong-mat.js']);
  } else if (f === 'public/app-ext/north-kaesong-shade.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-kaesong-trailer.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-sindo-tractor.js']);
  } else if (f === 'public/app-ext/north-kaesong-harvest.js') {
    assert.deepEqual(imps, ['./north-kaesong-verge.js', './north-pedestrian.js', './north-kaesong-worker.js', './north-display-kit.js', './north-kaesong-kernels.js', './north-kaesong-mat.js', './north-kaesong-ears.js', './north-kaesong-shade.js', './north-kaesong-trailer.js']);
  } else if (f === 'public/app-ext/north-kaesong-worker.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-kimchaek-kit.js', './north-pedestrian.js', './north-kaesong-ears.js']);
  } else if (f === 'public/app-ext/north-kaesong-verge.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-schoolyard-lights.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-schoolyard-school.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-schoolyard-lights.js']);
  } else if (f === 'public/app-ext/north-schoolyard-gates.js') {
    assert.deepEqual(imps, ['./north-schoolyard-bars.js', './north-schoolyard-path.js', './north-schoolyard-walls.js', './north-schoolyard-spiral.js', './north-display-kit.js', './north-schoolyard-school.js', './north-schoolyard-lights.js']);
  } else if (f === 'public/app-ext/north-schoolyard-spiral.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-schoolyard-walls.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-schoolyard-lights.js']);
  } else if (f === 'public/app-ext/north-schoolyard-bars.js') {
    assert.deepEqual(imps, ['./north-parked-bike.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-schoolyard-path.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sinhung-street.js') {
    assert.deepEqual(imps, ['./north-sinhung-form.js', './north-display-kit.js', './north-sinhung-joinery.js', './north-sinhung-paint.js', './north-sinhung-garden.js']);
  } else if (f === 'public/app-ext/north-jangsusan-yard.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-jangsusan-ink.js', './north-jangsusan-car.js', './north-jangsusan-gardens.js']);
  } else if (f === 'public/app-ext/north-jangsusan-car.js' || f === 'public/app-ext/north-jangsusan-gardens.js') {
    assert.deepEqual(imps, ['./north-jangsusan-ink.js']);
  } else if (f === 'public/app-ext/north-kilju-cement.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kilju-girders.js') {
    assert.deepEqual(imps, ['./north-spans.js', './north-kilju-cement.js']);
  } else if (f === 'public/app-ext/north-kilju-parapet.js') {
    assert.deepEqual(imps, ['./north-kilju-girders.js', './north-kilju-cement.js', './north-spans.js']);
  } else if (f === 'public/app-ext/north-kilju.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-kilju-girders.js', './north-kilju-parapet.js', './north-kilju-cement.js', './north-kilju-bank.js', './north-kilju-neighbours.js', './north-kilju-field.js', './north-kilju-riders.js']);
  } else if (f === 'public/app-ext/north-kilju-bank.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kilju-cement.js']);
  } else if (f === 'public/app-ext/north-rajin-catch.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-rajin-drying.js') {
    assert.deepEqual(imps, ['./north-rajin-catch.js']);
  } else if (f === 'public/app-ext/north-rajin-shops.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-form.js', './north-rajin-masonry.js', './north-rajin-flats.js']);
  } else if (f === 'public/app-ext/north-rajin-form.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-rajin-masonry.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-rajin-flats.js') {
    assert.deepEqual(imps, ['./north-rajin-masonry.js', './north-rajin-form.js']);
  } else if (f === 'public/app-ext/north-fuel-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-fuel-window.js']);
  } else if (f === 'public/app-ext/north-fuel-window.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-fuel-glyph.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-fuel-signs.js') {
    assert.deepEqual(imps, ['./north-fuel-glyph.js']);
  } else if (f === 'public/app-ext/north-fuel-dials.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-fuel-slabs.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-fuel-ink.js') {
    assert.deepEqual(imps, ['./north-fuel-glass.js', './north-fuel-signs.js', './north-fuel-dials.js', './north-fuel-slabs.js']);
  } else if (f === 'public/app-ext/north-fuel-dimensions.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-fuel-apron.js') {
    assert.deepEqual(imps, ['./north-fuel-slabs.js']);
  } else if (f === 'public/app-ext/north-fuel-court.js') {
    assert.deepEqual(imps, ['./north-fuel-tools.js', './north-fuel-firs.js', './north-fuel-fence.js', './north-fuel-store.js', './north-display-kit.js', './north-park-kit.js', './north-fuel-ink.js', './north-fuel-dimensions.js', './north-fuel-stops.js', './north-fuel-apron.js', './north-fuel-canopy.js', './north-fuel-masts.js', './north-fuel-pumps.js', './north-fuel-drums.js']);
  } else if (f === 'public/app-ext/north-fuel-stops.js') {
    assert.deepEqual(imps, ['./north-display-kit.js']);
  } else if (f === 'public/app-ext/north-fuel-canopy.js') {
    assert.deepEqual(imps, ['./north-fuel-truss.js', './north-fuel-dials.js', './north-fuel-signs.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-fuel-truss.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-fuel-masts.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-fuel-slabs.js', './north-fuel-apron.js']);
  } else if (f === 'public/app-ext/north-fuel-hose.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-fuel-pumps.js') {
    assert.deepEqual(imps, ['./north-fuel-masts.js', './north-fuel-dials.js', './north-fuel-signs.js', './north-fuel-hose.js']);
  } else if (f === 'public/app-ext/north-fuel-drums.js') {
    assert.deepEqual(imps, ['./north-fuel-dials.js', './north-fuel-masts.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-fuel-glass.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-fuel-bay.js') {
    assert.deepEqual(imps, ['./north-fuel-glass.js']);
  } else if (f === 'public/app-ext/north-fuel-store.js') {
    assert.deepEqual(imps, ['./north-fuel-glass.js', './north-fuel-dials.js', './north-fuel-bay.js']);
  } else if (f === 'public/app-ext/north-fuel-fence.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-fuel-firs.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-fuel-tools.js') {
    assert.deepEqual(imps, ['./north-fuel-fittings.js', './north-parked-bike.js', './north-moorings.js', './north-fuel-masts.js', './north-fuel-apron.js', './north-fuel-drums.js']);
  } else if (f === 'public/app-ext/north-fuel-fittings.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-fuel-apron.js']);
  } else if (f === 'public/app-ext/north-hamhung-turn.js') {
    assert.deepEqual(imps, ['./north-hamhung-apron.js', './north-hamhung-pipes.js', './north-hamhung-pair.js', './north-hamhung-trees.js', './north-hamhung-verge.js', './north-hamhung-bicycles.js', './north-hamhung-ground.js', './north-display-kit.js', './north-park-kit.js', './north-hamhung-sheet.js', './north-hamhung-pavement.js', './north-hamhung-flats.js', './north-hamhung-kitchen.js']);
  } else if (f === 'public/app-ext/north-hamhung-ground.js') {
    assert.deepEqual(imps, ['./north-display-kit.js']);
  } else if (f === 'public/app-ext/north-hamhung-sheet.js') {
    assert.deepEqual(imps, ['./north-hamhung-leaves.js', './north-hamhung-letters.js']);
  } else if (f === 'public/app-ext/north-hamhung-letters.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hamhung-wire.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-hamhung-sheet.js']);
  } else if (f === 'public/app-ext/north-hamhung-kitchen.js') {
    assert.deepEqual(imps, ['./north-hamhung-letters.js', './north-hamhung-sheet.js', './north-hamhung-wire.js']);
  } else if (f === 'public/app-ext/north-hamhung-pavement.js') {
    assert.deepEqual(imps, ['./north-hamhung-apron.js', './north-hamhung-sheet.js']);
  } else if (f === 'public/app-ext/north-hamhung-loggias.js') {
    assert.deepEqual(imps, ['./north-hamhung-sheet.js', './north-hamhung-sashes.js']);
  } else if (f === 'public/app-ext/north-hamhung-flats.js') {
    assert.deepEqual(imps, ['./north-hamhung-sashes.js', './north-hamhung-loggias.js', './north-hamhung-sheet.js']);
  } else if (f === 'public/app-ext/north-hamhung-sashes.js') {
    assert.deepEqual(imps, ['./north-hamhung-sheet.js']);
  } else if (f === 'public/app-ext/north-hamhung-bicycles.js') {
    assert.deepEqual(imps, ['./north-parked-bike.js', './north-kimchaek-kit.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-hamhung-leaves.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hamhung-trees.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kimchaek-kit.js', './north-hamhung-leaves.js']);
  } else if (f === 'public/app-ext/north-hamhung-verge.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-hamhung-sheet.js']);
  } else if (f === 'public/app-ext/north-hamhung-pair.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-hamhung-cart.js', './north-hamhung-roll.js', './north-hamhung-porters.js', './north-hamhung-coats.js', './north-hamhung-push.js', './north-hamhung-rounds.js']);
  } else if (f === 'public/app-ext/north-hamhung-cabbage.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-hamhung-cart.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-hamhung-cabbage.js', './north-hamhung-spokes.js']);
  } else if (f === 'public/app-ext/north-hamhung-spokes.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-hamhung-roll.js') {
    assert.deepEqual(imps, ['./north-hamhung-spokes.js']);
  } else if (f === 'public/app-ext/north-hamhung-rounds.js') {
    assert.deepEqual(imps, ['./north-hamhung-roll.js']);
  } else if (f === 'public/app-ext/north-hamhung-porters.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js', './north-hamhung-hair.js', './north-hamhung-coats.js']);
  } else if (f === 'public/app-ext/north-hamhung-push.js') {
    assert.deepEqual(imps, ['./north-hamhung-cart.js', './north-hamhung-steps.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-hamhung-steps.js') {
    assert.deepEqual(imps, ['./north-hamhung-roll.js']);
  } else if (f === 'public/app-ext/north-hamhung-coats.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js', './north-hamhung-hair.js']);
  } else if (f === 'public/app-ext/north-hamhung-hair.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-kimchaek-kit.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-hamhung-pipes.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-hamhung-apron.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-rajin-front.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-rajin-barber.js', './north-rajin-goods.js', './north-rajin-salon.js', './north-rajin-paint.js', './north-rajin-sashes.js', './north-rajin-trim.js', './north-rajin-paving.js', './north-rajin-trees.js']);
  } else if (f === 'public/app-ext/north-rajin-trim.js') {
    assert.deepEqual(imps, ['./north-rajin-form.js', './north-rajin-paint.js']);
  } else if (f === 'public/app-ext/north-rajin-trees.js') {
    assert.deepEqual(imps, ['./north-rajin-paint.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-rajin-paving.js') {
    assert.deepEqual(imps, ['./north-rajin-paint.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-rajin-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-rajin-salon.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-rajin-paint.js']);
  } else if (f === 'public/app-ext/north-rajin-goods.js') {
    assert.deepEqual(imps, ['./north-rajin-paint.js']);
  } else if (f === 'public/app-ext/north-rajin-barber.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-display-kit.js', './north-rajin-salon.js', './north-rigid-skin.js', './north-rajin-crossing.js', './north-rajin-people.js']);
  } else if (f === 'public/app-ext/north-rajin-people.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pedestrian.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-rajin-crossing.js') {
    assert.deepEqual(imps, ['./north-street-pedals.js']);
  } else if (f === 'public/app-ext/north-rajin-sashes.js') {
    assert.deepEqual(imps, ['./north-rajin-paint.js', './north-rajin-form.js']);
  } else if (f === 'public/app-ext/north-street-pedals.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-kilju-cycle.js', './north-kilju-coats.js']);
  } else if (f === 'public/app-ext/north-kilju-riders.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-street-pedals.js', './north-kilju-girders.js', './north-spans.js']);
  } else if (f === 'public/app-ext/north-kilju-cycle.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-kilju-coats.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-kilju-field.js') {
    assert.deepEqual(imps, ['./north-kilju-cement.js']);
  } else if (f === 'public/app-ext/north-kilju-neighbours.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-square-letters.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-square-counter.js') {
    assert.deepEqual(imps, ['./north-square-letters.js']);
  } else if (f === 'public/app-ext/north-square-shell.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-square-lead.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-square-dial.js') {
    assert.deepEqual(imps, ['./north-square-letters.js', './north-square-shell.js']);
  } else if (f === 'public/app-ext/north-square-telephones.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-square-letters.js', './north-square-counter.js', './north-square-shell.js', './north-square-lead.js', './north-square-dial.js']);
  } else if (f === 'public/app-ext/north-kimchaek-lane.js' || f === 'public/app-ext/north-kimchaek-river.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js', './north-pedestrian.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-arm-poses.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pedestrian.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-rice-ink.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-rice-blades.js') {
    assert.deepEqual(imps, ['./north-rice-ink.js']);
  } else if (f === 'public/app-ext/north-rice-grain.js') {
    assert.deepEqual(imps, ['./north-rice-ink.js']);
  } else if (f === 'public/app-ext/north-rice-sheet.js') {
    assert.deepEqual(imps, ['./north-rice-ink.js', './north-rice-grain.js', './north-rice-blades.js']);
  } else if (f === 'public/app-ext/north-rice-plots.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-rice-tread.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-rice-banks.js') {
    assert.deepEqual(imps, ['./north-rice-plots.js', './north-rice-tread.js', './north-rice-ink.js']);
  } else if (f === 'public/app-ext/north-rice-tiles.js') {
    assert.deepEqual(imps, ['./north-rice-tread.js', './north-rice-ink.js']);
  } else if (f === 'public/app-ext/north-rice-rows.js') {
    assert.deepEqual(imps, ['./north-rice-work.js', './north-rice-ink.js', './north-rice-tread.js']);
  } else if (f === 'public/app-ext/north-rice-crop.js') {
    assert.deepEqual(imps, ['./north-rice-straw.js', './north-rice-mud.js', './north-rice-stacks.js', './north-rice-season.js', './north-display-kit.js', './north-park-kit.js', './north-rice-ink.js', './north-rice-sheet.js', './north-rice-tiles.js', './north-rice-banks.js', './north-rice-rows.js']);
  } else if (f === 'public/app-ext/north-paddy-forge.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-paddy-wheels.js') {
    assert.deepEqual(imps, ['./north-paddy-forge.js']);
  } else if (f === 'public/app-ext/north-paddy-cab.js') {
    assert.deepEqual(imps, ['./north-paddy-forge.js', './north-paddy-enamel.js', './north-paddy-wheels.js']);
  } else if (f === 'public/app-ext/north-paddy-motor.js') {
    assert.deepEqual(imps, ['./north-paddy-forge.js', './north-paddy-enamel.js']);
  } else if (f === 'public/app-ext/north-paddy-teeth.js') {
    assert.deepEqual(imps, ['./north-paddy-forge.js', './north-paddy-enamel.js']);
  } else if (f === 'public/app-ext/north-paddy-enamel.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-paddy-tractor.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-paddy-forge.js', './north-paddy-enamel.js', './north-paddy-wheels.js', './north-paddy-cab.js', './north-paddy-motor.js', './north-paddy-teeth.js', './north-paddy-rows.js']);
  } else if (f === 'public/app-ext/north-paddy-rows.js') {
    assert.deepEqual(imps, ['./north-paddy-enamel.js']);
  } else if (f === 'public/app-ext/north-paddy-road.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-paddy-tractor.js']);
  } else if (f === 'public/app-ext/north-rice-fields.js') {
    assert.deepEqual(imps, ['./north-rice-farmers.js', './north-rice-work.js', './north-rice-stacks.js', './north-rice-plots.js', './north-rice-crop.js', './north-rice-tread.js']);
  } else if (f === 'public/app-ext/north-rice-season.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-rice-sheaf.js') {
    assert.deepEqual(imps, ['./north-rice-ink.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-rice-stacks.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-rice-sheaf.js', './north-rice-tread.js']);
  } else if (f === 'public/app-ext/north-rice-work.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-rice-hats.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-rice-farmers.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-rice-dress.js', './north-rice-seedlings.js', './north-rice-sheaf.js', './north-rice-tying.js', './north-rice-shift.js', './north-rice-tread.js']);
  } else if (f === 'public/app-ext/north-rice-gesture.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-rice-shift.js') {
    assert.deepEqual(imps, ['./north-rice-gesture.js']);
  } else if (f === 'public/app-ext/north-rice-dress.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js', './north-rice-hats.js']);
  } else if (f === 'public/app-ext/north-rice-tying.js') {
    assert.deepEqual(imps, ['./north-rice-gesture.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-rice-seedlings.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-rice-ink.js']);
  } else if (f === 'public/app-ext/north-rice-mud.js') {
    assert.deepEqual(imps, ['./north-rice-ink.js', './north-rice-tread.js', './north-rice-gesture.js']);
  } else if (f === 'public/app-ext/north-rice-straw.js') {
    assert.deepEqual(imps, ['./north-rice-ink.js', './north-rice-tread.js']);
  } else if (f === 'public/app-ext/north-cosmos.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-field-edges.js') {
    assert.deepEqual(imps, ['./north-cosmos.js']);
  } else if (f === 'public/app-ext/north-onsong-letters.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-onsong-lessons.js') {
    assert.deepEqual(imps, ['./north-onsong-circuit.js', './north-onsong-letters.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-onsong-wheel.js') {
    assert.deepEqual(imps, ['./north-onsong-letters.js', './north-onsong-circuit.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-onsong-circuit.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-onsong-island.js') {
    assert.deepEqual(imps, ['./north-onsong-circuit.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-onsong-park.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-onsong-circuit.js', './north-onsong-letters.js', './north-onsong-wheel.js', './north-onsong-lessons.js', './north-onsong-drive.js', './north-onsong-grounds.js', './north-onsong-island.js']);
  } else if (f === 'public/app-ext/north-onsong-cars.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-onsong-rider.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-onsong-drive.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-onsong-cars.js', './north-onsong-rider.js', './north-onsong-circuit.js']);
  } else if (f === 'public/app-ext/north-onsong-grounds.js') {
    assert.deepEqual(imps, ['./north-onsong-circuit.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-samjigang-beds.js') {
    assert.deepEqual(imps, ['./north-samjigang-paint.js']);
  } else if (f === 'public/app-ext/north-samjigang-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-samjigang-tank.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-samjigang-paint.js']);
  } else if (f === 'public/app-ext/north-samjigang.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-samjigang-paint.js', './north-samjigang-beds.js', './north-samjigang-trailer.js', './north-samjigang-scoop.js', './north-samjigang-tank.js']);
  } else if (f === 'public/app-ext/north-samjigang-scoop.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-arm-poses.js', './north-pedestrian.js', './north-moorings.js', './north-samjigang-paint.js', './north-samjigang-tank.js']);
  } else if (f === 'public/app-ext/north-samjigang-trailer.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-samjigang-tank.js', './north-samjigang-paint.js']);
  } else if (f === 'public/app-ext/north-well-paint.js') {
    assert.deepEqual(imps, ['./north-well-earth.js', './north-well-wash.js']);
  } else if (f === 'public/app-ext/north-well-forms.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-well-paint.js']);
  } else if (f === 'public/app-ext/north-well-pump.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-well-paint.js', './north-well-forms.js']);
  } else if (f === 'public/app-ext/north-well-landings.js') {
    assert.deepEqual(imps, ['./north-well-forms.js', './north-well-paint.js']);
  } else if (f === 'public/app-ext/north-well-rings.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-well-paint.js', './north-well-forms.js', './north-well-landings.js']);
  } else if (f === 'public/app-ext/north-well-courts.js') {
    assert.deepEqual(imps, ['./north-well-earth.js', './north-well-wash.js', './north-display-kit.js', './north-well-paint.js', './north-well-landings.js', './north-well-pump.js', './north-well-rings.js']);
  } else if (f === 'public/app-ext/north-well-wash.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-well-earth.js') {
    assert.deepEqual(imps, ['./north-well-paint.js']);
  } else if (f === 'public/app-ext/north-taehongdan.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-taehongdan-paint.js', './north-taehongdan-rows.js', './north-taehongdan-hand.js', './north-taehongdan-machines.js', './north-taehongdan-delivery.js']);
  } else if (f === 'public/app-ext/north-taehongdan-belt.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-taehongdan-delivery.js') {
    assert.deepEqual(imps, ['./north-taehongdan-paint.js', './north-pedestrian.js', './north-taehongdan-belt.js', './north-taehongdan-lift.js', './north-taehongdan-cheeks.js', './north-taehongdan-crop.js']);
  } else if (f === 'public/app-ext/north-taehongdan-lift.js') {
    assert.deepEqual(imps, ['./north-taehongdan-belt.js']);
  } else if (f === 'public/app-ext/north-taehongdan-cheeks.js') {
    assert.deepEqual(imps, ['./north-taehongdan-belt.js', './north-taehongdan-lift.js']);
  } else if (f === 'public/app-ext/north-taehongdan-crop.js') {
    assert.deepEqual(imps, ['./north-taehongdan-hand.js', './north-taehongdan-paint.js', './north-taehongdan-belt.js']);
  } else if (f === 'public/app-ext/north-taehongdan-paint.js') {
    assert.deepEqual(imps, ['./north-display-kit.js']);
  } else if (f === 'public/app-ext/north-taehongdan-rows.js') {
    assert.deepEqual(imps, ['./north-taehongdan-paint.js']);
  } else if (f === 'public/app-ext/north-taehongdan-hand.js') {
    assert.deepEqual(imps, ['./north-taehongdan-paint.js', './north-arm-poses.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-taehongdan-machines.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-nampho-flats.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-nampho-sashes.js', './north-nampho-flues.js', './north-nampho-returns.js']);
  } else if (f === 'public/app-ext/north-nampho-sashes.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-nampho-returns.js') {
    assert.deepEqual(imps, ['./north-nampho-sashes.js']);
  } else if (f === 'public/app-ext/north-nampho-flues.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-nampho-schoolmates.js') {
    assert.deepEqual(imps, ['./north-pukan-coats.js', './north-pukan-pupils.js', './north-pukan-skirt.js', './north-pedestrian.js', './north-display-kit.js', './north-rigid-skin.js']);
  } else if (f === 'public/app-ext/north-nampho-kerb.js') {
    assert.deepEqual(imps, ['./north-park-kit.js', './north-nampho-walkway.js', './north-display-kit.js']);
  } else if (f === 'public/app-ext/north-nampho-gate.js') {
    assert.deepEqual(imps, ['./north-nampho-walkway.js', './north-display-kit.js', './north-nampho-kerb.js', './north-nampho-schoolmates.js']);
  } else if (f === 'public/app-ext/north-nampho-walkway.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unjong-table.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-unjong-goods.js', './north-unjong-uniforms.js', './north-unjong-shift.js']);
  } else if (f === 'public/app-ext/north-unjong-uniforms.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-unjong-goods.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-unjong-shift.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-rimhan.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rimhan-steps.js']);
    assert.equal(typeof (await import('../' + f)).default, 'function');
  } else if (f === 'public/app-ext/north-rimhan-courts.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-sinuiju-kit.js', './north-rimhan-steps.js']);
  } else if (f === 'public/app-ext/north-rimhan-steps.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-gaepung-cattle.js') {
    assert.deepEqual(imps, ['./north-oxen.js']);
  } else if (f === 'public/app-ext/north-gaepung-gait.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-gaepung-cattle.js']);
  } else if (f === 'public/app-ext/north-gaepung-cart.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-oxen.js']);
  } else if (f === 'public/app-ext/north-gaepung-freight.js') {
    assert.deepEqual(imps, ['./north-oxen.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-gaepung-handler.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-pedestrian.js', './north-moorings.js', './north-oxen.js']);
  } else if (f === 'public/app-ext/north-gaepung-lead.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-gaepung-gait.js', './north-gaepung-handler.js']);
  } else if (f === 'public/app-ext/north-gaepung-trip.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-gaepung-cattle.js', './north-gaepung-gait.js', './north-gaepung-cart.js', './north-gaepung-freight.js', './north-gaepung-handler.js', './north-gaepung-lead.js']);
  } else if (f === 'public/app-ext/north-gaepung-lane.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-gaepung-print.js', './north-gaepung-way.js', './north-gaepung-rice.js', './north-gaepung-hay.js', './north-gaepung-season.js', './north-gaepung-trip.js']);
  } else if (f === 'public/app-ext/north-gaepung-way.js') {
    assert.deepEqual(imps, ['./north-gaepung-print.js', './north-parked-bike.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-gaepung-season.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-gaepung-rice.js') {
    assert.deepEqual(imps, ['./north-gaepung-print.js']);
  } else if (f === 'public/app-ext/north-gaepung-hay.js') {
    assert.deepEqual(imps, ['./north-gaepung-print.js']);
  } else if (f === 'public/app-ext/north-gaepung-print.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-oxen.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-rigid-skin.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-foreshore-pools.js') {
    assert.deepEqual(imps, ['./north-foreshore-landing.js', './north-foreshore-pair.js', './north-foreshore-tread.js', './north-display-kit.js', './north-foreshore-beach.js', './north-foreshore-stones.js']);
  } else if (f === 'public/app-ext/north-foreshore-beach.js') {
    assert.deepEqual(imps, ['./north-foreshore-landing.js', './north-display-kit.js', './north-foreshore-dory.js', './north-foreshore-floats.js', './north-foreshore-stones.js', './north-foreshore-twine.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-foreshore-twine.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-foreshore-dory.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-foreshore-twine.js']);
  } else if (f === 'public/app-ext/north-foreshore-floats.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-foreshore-twine.js']);
  } else if (f === 'public/app-ext/north-foreshore-stones.js') {
    assert.deepEqual(imps, ['./north-foreshore-tide.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-foreshore-tread.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-foreshore-clothes.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-foreshore-pair.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-foreshore-pose.js', './north-foreshore-tools.js', './north-foreshore-stones.js']);
  } else if (f === 'public/app-ext/north-foreshore-pose.js') {
    assert.deepEqual(imps, ['./north-foreshore-clothes.js', './north-foreshore-tools.js', './north-pegae-tube.js', './north-foreshore-stones.js', './north-foreshore-floats.js']);
  } else if (f === 'public/app-ext/north-foreshore-tools.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-foreshore-clothes.js']);
  } else if (f === 'public/app-ext/north-foreshore-tide.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-foreshore-landing.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-display-kit.js']);
  } else if (f === 'public/app-ext/north-posang.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-moorings.js', './north-oxen.js', './north-arm-poses.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-hoeryong-walk-type.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hoeryong-walk-print.js') {
    assert.deepEqual(imps, ['./north-hoeryong-walk-type.js']);
  } else if (f === 'public/app-ext/north-hoeryong-walk-steps.js') {
    assert.deepEqual(imps, ['./north-hoeryong-walk-type.js']);
  } else if (f === 'public/app-ext/north-hoeryong-walk-stone.js') {
    assert.deepEqual(imps, ['./north-hoeryong-walk-type.js']);
  } else if (f === 'public/app-ext/north-hoeryong-walk-willow.js') {
    assert.deepEqual(imps, ['./north-hoeryong-walk-type.js']);
  } else if (f === 'public/app-ext/north-hoeryong-walk-pine.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hoeryong-walk-shade.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-hoeryong-walk-type.js', './north-hoeryong-walk-willow.js']);
  } else if (f === 'public/app-ext/north-hoeryong-walk-street.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-hoeryong-walk-type.js', './north-hoeryong-walk-print.js', './north-hoeryong-walk-pine.js', './north-hoeryong-walk-stone.js', './north-hoeryong-walk-steps.js', './north-hoeryong-walk-shade.js']);
  } else if (f === 'public/app-ext/north-hoeryong-row.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-hoeryong-pavement.js', './north-hoeryong-paint.js', './north-hoeryong-form.js', './north-hoeryong-avenue.js', './north-hoeryong-details.js', './north-hoeryong-tables.js', './north-hoeryong-bowls.js', './north-hoeryong-kitchen.js', './north-hoeryong-room.js', './north-hoeryong-shift.js', './north-hoeryong-verge.js']);
  } else if (f === 'public/app-ext/north-hoeryong-pavement.js') {
    assert.deepEqual(imps, ['./north-hoeryong-paint.js']);
  } else if (f === 'public/app-ext/north-hoeryong-form.js') {
    assert.deepEqual(imps, ['./north-hoeryong-details.js', './north-hoeryong-casements.js', './north-hoeryong-pavement.js', './north-hoeryong-paint.js']);
  } else if (f === 'public/app-ext/north-hoeryong-verge.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-hoeryong-paint.js']);
  } else if (f === 'public/app-ext/north-hoeryong-paint.js') {
    assert.deepEqual(imps, ['./north-hoeryong-casements.js', './north-hoeryong-ornament.js']);
  } else if (f === 'public/app-ext/north-hoeryong-ornament.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hoeryong-room.js') {
    assert.deepEqual(imps, ['./north-hoeryong-pavement.js', './north-hoeryong-paint.js']);
  } else if (f === 'public/app-ext/north-hoeryong-tables.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-hoeryong-paint.js', './north-hoeryong-pavement.js']);
  } else if (f === 'public/app-ext/north-hoeryong-kitchen.js') {
    assert.deepEqual(imps, ['./north-hoeryong-paint.js', './north-hoeryong-pavement.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-hoeryong-bowls.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-arm-poses.js', './north-hoeryong-pavement.js', './north-hoeryong-tables.js']);
  } else if (f === 'public/app-ext/north-hoeryong-knead.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-hoeryong-chef.js', './north-hoeryong-kitchen.js']);
  } else if (f === 'public/app-ext/north-hoeryong-chef.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-arm-poses.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-hoeryong-errands.js') {
    assert.deepEqual(imps, ['./north-street-pedals.js']);
  } else if (f === 'public/app-ext/north-hoeryong-shift.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-display-kit.js', './north-rigid-skin.js', './north-hoeryong-pavement.js', './north-hoeryong-kitchen.js', './north-hoeryong-chef.js', './north-hoeryong-knead.js', './north-hoeryong-guests.js', './north-hoeryong-errands.js']);
  } else if (f === 'public/app-ext/north-hoeryong-casements.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hoeryong-avenue.js') {
    assert.deepEqual(imps, ['./north-hoeryong-paint.js', './north-hoeryong-casements.js']);
  } else if (f === 'public/app-ext/north-hoeryong-details.js') {
    assert.deepEqual(imps, ['./north-parked-bike.js', './north-moorings.js', './north-hoeryong-casements.js', './north-hoeryong-paint.js']);
  } else if (f === 'public/app-ext/north-hoeryong-guests.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pedestrian.js', './north-arm-poses.js', './north-moorings.js', './north-display-kit.js']);
  } else if (f === 'public/app-ext/north-sepho-plans.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-corn-strings.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sepho-roofs.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sepho-barn.js') {
    assert.deepEqual(imps, ['./north-sepho-plans.js', './north-sepho-roofs.js']);
  } else if (f === 'public/app-ext/north-pyongsong-ground.js') {
    assert.deepEqual(imps, ['./north-display-kit.js']);
  } else if (f === 'public/app-ext/north-pyongsong-turn.js') {
    assert.deepEqual(imps, ['./north-pyongsong-people.js', './north-display-kit.js', './north-park-kit.js', './north-pyongsong-ground.js', './north-pyongsong-paint.js', './north-pyongsong-yard.js']);
  } else if (f === 'public/app-ext/north-pyongsong-paint.js') {
    assert.deepEqual(imps, ['./north-pyongsong-spray.js', './north-pyongsong-cards.js']);
  } else if (f === 'public/app-ext/north-pyongsong-cards.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pyongsong-yard.js') {
    assert.deepEqual(imps, ['./north-pyongsong-poplars.js', './north-pyongsong-water.js', './north-pyongsong-cycle.js', './north-kimchaek-kit.js', './north-pyongsong-tyres.js', './north-pyongsong-body.js', './north-pyongsong-bay.js']);
  } else if (f === 'public/app-ext/north-pyongsong-bay.js') {
    assert.deepEqual(imps, ['./north-pyongsong-paint.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-pyongsong-tyres.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-pyongsong-body.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pyongsong-steps.js', './north-pyongsong-windows.js', './north-pyongsong-engine.js', './north-pyongsong-nose.js']);
  } else if (f === 'public/app-ext/north-pyongsong-skirt.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-pyongsong-windows.js') {
    assert.deepEqual(imps, ['./north-pyongsong-paint.js', './north-pyongsong-skirt.js']);
  } else if (f === 'public/app-ext/north-pyongsong-steps.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-pyongsong-paint.js']);
  } else if (f === 'public/app-ext/north-pyongsong-engine.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pyongsong-paint.js']);
  } else if (f === 'public/app-ext/north-pyongsong-screen.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-pyongsong-paint.js', './north-pyongsong-cards.js']);
  } else if (f === 'public/app-ext/north-pyongsong-nose.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pyongsong-screen.js', './north-pyongsong-lamps.js']);
  } else if (f === 'public/app-ext/north-pyongsong-lamps.js') {
    assert.deepEqual(imps, ['./north-pyongsong-tyres.js']);
  } else if (f === 'public/app-ext/north-pyongsong-cycle.js') {
    assert.deepEqual(imps, ['./north-parked-bike.js', './north-kimchaek-kit.js', './north-moorings.js', './north-pyongsong-tyres.js']);
  } else if (f === 'public/app-ext/north-pyongsong-water.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kimchaek-kit.js', './north-pyongsong-flask.js']);
  } else if (f === 'public/app-ext/north-pyongsong-flask.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-pyongsong-parcels.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-pyongsong-barrow.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-pyongsong-tyres.js', './north-pyongsong-parcels.js']);
  } else if (f === 'public/app-ext/north-pyongsong-clothes.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-pyongsong-limbs.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js', './north-pyongsong-clothes.js']);
  } else if (f === 'public/app-ext/north-pyongsong-lane.js') {
    assert.deepEqual(imps, ['./north-pyongsong-barrow.js']);
  } else if (f === 'public/app-ext/north-pyongsong-march.js') {
    assert.deepEqual(imps, ['./north-pyongsong-lane.js']);
  } else if (f === 'public/app-ext/north-pyongsong-haul.js') {
    assert.deepEqual(imps, ['./north-pyongsong-march.js', './north-pyongsong-pose.js']);
  } else if (f === 'public/app-ext/north-pyongsong-pose.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-pyongsong-satchel.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-pyongsong-wait.js') {
    assert.deepEqual(imps, ['./north-pyongsong-pose.js']);
  } else if (f === 'public/app-ext/north-pyongsong-people.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-pyongsong-barrow.js', './north-pyongsong-limbs.js', './north-pyongsong-satchel.js', './north-pyongsong-wait.js', './north-pyongsong-lane.js', './north-pyongsong-haul.js', './north-pyongsong-clock.js']);
  } else if (f === 'public/app-ext/north-pyongsong-clock.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pyongsong-poplars.js') {
    assert.deepEqual(imps, ['./north-pyongsong-spray.js', './north-kimchaek-kit.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-pyongsong-spray.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jongphyong-turn.js') {
    assert.deepEqual(imps, ['./north-jongphyong-track.js', './north-jongphyong-loft.js', './north-jongphyong-bank.js', './north-jongphyong-sill.js', './north-jongphyong-wayside.js', './north-jongphyong-repair.js', './north-jongphyong-yard.js', './north-jongphyong-paint.js', './north-display-kit.js', './north-park-kit.js', './north-jongphyong-ground.js', './north-jongphyong-moped.js']);
  } else if (f === 'public/app-ext/north-jongphyong-ground.js') {
    assert.deepEqual(imps, ['./north-display-kit.js']);
  } else if (f === 'public/app-ext/north-jongphyong-wheel.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-jongphyong-drive.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kimchaek-kit.js', './north-jongphyong-wheel.js']);
  } else if (f === 'public/app-ext/north-jongphyong-saddle.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-jongphyong-wheel.js']);
  } else if (f === 'public/app-ext/north-jongphyong-rack.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-jongphyong-wheel.js']);
  } else if (f === 'public/app-ext/north-jongphyong-bars.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kimchaek-kit.js', './north-jongphyong-wheel.js']);
  } else if (f === 'public/app-ext/north-jongphyong-moped.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-jongphyong-wheel.js', './north-jongphyong-drive.js', './north-jongphyong-bars.js', './north-jongphyong-saddle.js', './north-jongphyong-rack.js']);
  } else if (f === 'public/app-ext/north-jongphyong-paint.js') {
    assert.deepEqual(imps, ['./north-jongphyong-vine.js', './north-jongphyong-straw.js', './north-jongphyong-leaves.js']);
  } else if (f === 'public/app-ext/north-jongphyong-yard.js') {
    assert.deepEqual(imps, ['./north-jongphyong-moped.js', './north-jongphyong-paint.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-jongphyong-cloth.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-moorings.js', './north-jongphyong-hat.js']);
  } else if (f === 'public/app-ext/north-jongphyong-hat.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-jongphyong-kit.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kimchaek-kit.js', './north-jongphyong-wheel.js']);
  } else if (f === 'public/app-ext/north-jongphyong-service.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-jongphyong-repair.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-jongphyong-moped.js', './north-jongphyong-cloth.js', './north-jongphyong-kit.js', './north-jongphyong-service.js']);
  } else if (f === 'public/app-ext/north-jongphyong-leaves.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jongphyong-poplar.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-jongphyong-leaves.js']);
  } else if (f === 'public/app-ext/north-jongphyong-wayside.js') {
    assert.deepEqual(imps, ['./north-jongphyong-grass.js', './north-jongphyong-field.js', './north-kimchaek-kit.js', './north-jongphyong-poplar.js']);
  } else if (f === 'public/app-ext/north-jongphyong-sill.js') {
    assert.deepEqual(imps, ['./north-insam-cycle.js', './north-jongphyong-paint.js', './north-kimchaek-kit.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-jongphyong-bank.js') {
    assert.deepEqual(imps, ['./north-display-kit.js']);
  } else if (f === 'public/app-ext/north-jongphyong-straw.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jongphyong-loft.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kimchaek-kit.js', './north-jongphyong-reed.js', './north-jongphyong-cap.js']);
  } else if (f === 'public/app-ext/north-jongphyong-reed.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-jongphyong-straw.js']);
  } else if (f === 'public/app-ext/north-jongphyong-cap.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-jongphyong-straw.js']);
  } else if (f === 'public/app-ext/north-jongphyong-vine.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jongphyong-field.js') {
    assert.deepEqual(imps, ['./north-jongphyong-vine.js', './north-jongphyong-paint.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-jongphyong-grass.js') {
    assert.deepEqual(imps, ['./north-jongphyong-leaves.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-jongphyong-track.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-jongphyong-paint.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-unbong-print.js') {
    assert.deepEqual(imps, ['./north-unbong-sprig.js', './north-unbong-leaves.js', './north-unbong-clay.js']);
  } else if (f === 'public/app-ext/north-unbong-frames.js') {
    assert.deepEqual(imps, ['./north-unbong-print.js']);
  } else if (f === 'public/app-ext/north-unbong-homes.js') {
    assert.deepEqual(imps, ['./north-unbong-roof.js', './north-unbong-frames.js', './north-unbong-entrance.js', './north-unbong-print.js']);
  } else if (f === 'public/app-ext/north-unbong-roof.js') {
    assert.deepEqual(imps, ['./north-unbong-print.js']);
  } else if (f === 'public/app-ext/north-unbong-entrance.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unbong-court.js') {
    assert.deepEqual(imps, ['./north-unbong-needles.js', './north-unbong-square.js', './north-unbong-hall.js', './north-unbong-crocks.js', './north-unbong-people.js', './north-unbong-beds.js', './north-unbong-fence.js', './north-unbong-paths.js', './north-unbong-slope.js', './north-display-kit.js', './north-park-kit.js', './north-unbong-print.js', './north-unbong-homes.js']);
  } else if (f === 'public/app-ext/north-unbong-slope.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-unbong-homes.js', './north-unbong-roof.js']);
  } else if (f === 'public/app-ext/north-unbong-clay.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unbong-paths.js') {
    assert.deepEqual(imps, ['./north-unbong-clay.js', './north-unbong-homes.js']);
  } else if (f === 'public/app-ext/north-unbong-fence.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unbong-beds.js') {
    assert.deepEqual(imps, ['./north-unbong-canopy.js', './north-unbong-leaves.js', './north-unbong-clay.js']);
  } else if (f === 'public/app-ext/north-unbong-leaves.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unbong-apron.js') {
    assert.deepEqual(imps, ['./north-unbong-fold.js', './north-kimchaek-kit.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-unbong-kimchi.js') {
    assert.deepEqual(imps, ['./north-unbong-blue.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-unbong-motion.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-unbong-people.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-unbong-apron.js', './north-unbong-kimchi.js', './north-unbong-motion.js']);
  } else if (f === 'public/app-ext/north-unbong-fold.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unbong-crocks.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unbong-blue.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unbong-door.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unbong-relief.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-unbong-hall.js') {
    assert.deepEqual(imps, ['./north-unbong-frames.js', './north-unbong-relief.js', './north-unbong-door.js']);
  } else if (f === 'public/app-ext/north-unbong-square.js') {
    assert.deepEqual(imps, ['./north-unbong-clay.js', './north-unbong-paths.js']);
  } else if (f === 'public/app-ext/north-unbong-sprig.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unbong-canopy.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-unbong-sprig.js']);
  } else if (f === 'public/app-ext/north-unbong-needles.js') {
    assert.deepEqual(imps, ['./north-unbong-sprig.js']);
  } else if (f === 'public/app-ext/north-sepho-house.js') {
    assert.deepEqual(imps, ['./north-sepho-roofs.js']);
  } else if (f === 'public/app-ext/north-sepho-yards.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-sepho-plans.js', './north-sepho-barn.js', './north-sepho-house.js']);
  } else if (f === 'public/app-ext/north-sepho-paint.js') {
    assert.deepEqual(imps, ['./north-sepho-fibres.js']);
  } else if (f === 'public/app-ext/north-sepho-fibres.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sepho-louvre.js') {
    assert.deepEqual(imps, ['./north-sepho-paint.js', './north-sepho-roofs.js', './north-sepho-plans.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-sepho-pens.js') {
    assert.deepEqual(imps, ['./north-sepho-roofs.js', './north-sepho-plans.js', './north-sepho-paint.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-sepho-pasture.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-sepho-plans.js', './north-sepho-paint.js', './north-sepho-louvre.js', './north-sepho-pens.js', './north-sepho-flock.js', './north-sepho-hill.js', './north-sepho-water.js', './north-sepho-tools.js', './north-sepho-season.js', './north-sepho-lane.js', './north-sepho-hay.js']);
  } else if (f === 'public/app-ext/north-sepho-hay.js') {
    assert.deepEqual(imps, ['./north-sepho-roofs.js', './north-sepho-plans.js', './north-moorings.js', './north-sepho-paint.js']);
  } else if (f === 'public/app-ext/north-sepho-lane.js') {
    assert.deepEqual(imps, ['./north-sepho-paint.js', './north-sepho-roofs.js', './north-sepho-plans.js']);
  } else if (f === 'public/app-ext/north-sepho-flock.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-sepho-fleece.js', './north-sepho-graze.js', './north-sepho-wool.js', './north-sepho-shirt.js', './north-sepho-rake.js', './north-sepho-guard.js']);
  } else if (f === 'public/app-ext/north-sepho-fleece.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-sepho-graze.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-sepho-fleece.js']);
  } else if (f === 'public/app-ext/north-sepho-hill.js') {
    assert.deepEqual(imps, ['./north-sepho-roofs.js', './north-sepho-paint.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-sepho-season.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sepho-guard.js') {
    assert.deepEqual(imps, ['./north-display-kit.js']);
  } else if (f === 'public/app-ext/north-sepho-wool.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sepho-water.js') {
    assert.deepEqual(imps, ['./north-sepho-roofs.js', './north-sepho-plans.js', './north-moorings.js', './north-sepho-paint.js']);
  } else if (f === 'public/app-ext/north-sepho-tools.js') {
    assert.deepEqual(imps, ['./north-sepho-roofs.js', './north-moorings.js', './north-sepho-paint.js']);
  } else if (f === 'public/app-ext/north-sepho-shirt.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-pedestrian.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-sepho-rake.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-pukan-plots.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pukan-rafters.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pukan-hipped.js') {
    assert.deepEqual(imps, ['./north-pukan-rafters.js']);
  } else if (f === 'public/app-ext/north-pukan-courts.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-pukan-plots.js', './north-pukan-bays.js', './north-pukan-hipped.js']);
  } else if (f === 'public/app-ext/north-pukan-bays.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pukan-tiles.js') {
    assert.deepEqual(imps, ['./north-pukan-paint.js', './north-pukan-rafters.js']);
  } else if (f === 'public/app-ext/north-pukan-finish.js') {
    assert.deepEqual(imps, ['./north-pukan-bays.js', './north-pukan-paint.js', './north-pukan-plots.js']);
  } else if (f === 'public/app-ext/north-pukan-paint.js') {
    assert.deepEqual(imps, ['./north-pukan-grain.js']);
  } else if (f === 'public/app-ext/north-pukan-grain.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pukan-lane.js') {
    assert.deepEqual(imps, ['./north-pukan-neighbours.js', './north-pukan-yard.js', './north-pukan-grove.js', './north-pukan-lines.js', './north-display-kit.js', './north-park-kit.js', './north-pukan-paint.js', './north-pukan-finish.js', './north-pukan-path.js', './north-pukan-gate.js', './north-pukan-plots.js', './north-pukan-walls.js', './north-pukan-tiles.js']);
  } else if (f === 'public/app-ext/north-pukan-path.js') {
    assert.deepEqual(imps, ['./north-pukan-paint.js', './north-pukan-plots.js']);
  } else if (f === 'public/app-ext/north-pukan-gate.js') {
    assert.deepEqual(imps, ['./north-pukan-paint.js', './north-pukan-plots.js', './north-pukan-finish.js']);
  } else if (f === 'public/app-ext/north-pukan-walls.js') {
    assert.deepEqual(imps, ['./north-pukan-paint.js', './north-pukan-gate.js', './north-pukan-finish.js']);
  } else if (f === 'public/app-ext/north-pukan-grove.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-pukan-paint.js', './north-pukan-finish.js', './north-pukan-plots.js']);
  } else if (f === 'public/app-ext/north-pukan-lines.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-pukan-rafters.js', './north-pukan-finish.js', './north-pukan-plots.js', './north-pukan-paint.js']);
  } else if (f === 'public/app-ext/north-pukan-yard.js') {
    assert.deepEqual(imps, ['./north-pukan-paint.js', './north-moorings.js', './north-pukan-plots.js', './north-pukan-finish.js']);
  } else if (f === 'public/app-ext/north-pukan-visits.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pukan-walk.js']);
  } else if (f === 'public/app-ext/north-pukan-neighbours.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-pukan-skirt.js', './north-pukan-coats.js', './north-pukan-pupils.js', './north-pukan-water.js', './north-pukan-visits.js']);
  } else if (f === 'public/app-ext/north-pukan-bookbag.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-pukan-coats.js') {
    assert.deepEqual(imps, ['./north-pukan-skirt.js', './north-pukan-shoes.js', './north-pedestrian.js', './north-arm-poses.js', './north-moorings.js', './north-pukan-bookbag.js']);
  } else if (f === 'public/app-ext/north-pukan-water.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-pedestrian.js', './north-pukan-plots.js']);
  } else if (f === 'public/app-ext/north-pukan-walk.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-pukan-pupils.js') {
    assert.deepEqual(imps, ['./north-pukan-skirt.js', './north-pedestrian.js', './north-pukan-walk.js']);
  } else if (f === 'public/app-ext/north-pukan-shoes.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-pukan-skirt.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-ragwon-paint.js') {
    assert.deepEqual(imps, ['./north-ragwon-glass.js']);
  } else if (f === 'public/app-ext/north-ragwon-glass.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-ragwon-gables.js') {
    assert.deepEqual(imps, ['./north-ragwon-paint.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-ragwon-windows.js') {
    assert.deepEqual(imps, ['./north-ragwon-paint.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-ragwon-homes.js') {
    assert.deepEqual(imps, ['./north-ragwon-paint.js', './north-ragwon-gables.js', './north-ragwon-windows.js']);
  } else if (f === 'public/app-ext/north-ragwon-bay.js') {
    assert.deepEqual(imps, ['./north-ragwon-hall.js', './north-ragwon-piers.js', './north-ragwon-vessel.js', './north-ragwon-fittings.js', './north-ragwon-planting.js', './north-ragwon-lanes.js', './north-ragwon-room.js', './north-ragwon-quay.js', './north-ragwon-course.js', './north-display-kit.js', './north-park-kit.js', './north-ragwon-paint.js', './north-ragwon-homes.js']);
  } else if (f === 'public/app-ext/north-ragwon-course.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-ragwon-quay.js') {
    assert.deepEqual(imps, ['./north-ragwon-paint.js']);
  } else if (f === 'public/app-ext/north-ragwon-room.js') {
    assert.deepEqual(imps, ['./north-ragwon-hearth.js', './north-ragwon-paint.js', './north-ragwon-windows.js']);
  } else if (f === 'public/app-ext/north-ragwon-lanes.js') {
    assert.deepEqual(imps, ['./north-ragwon-paint.js', './north-ragwon-quay.js']);
  } else if (f === 'public/app-ext/north-ragwon-planting.js') {
    assert.deepEqual(imps, ['./north-ragwon-quay.js', './north-ragwon-paint.js']);
  } else if (f === 'public/app-ext/north-ragwon-fittings.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-ragwon-quay.js', './north-ragwon-paint.js']);
  } else if (f === 'public/app-ext/north-ragwon-hearth.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-ragwon-paint.js']);
  } else if (f === 'public/app-ext/north-ragwon-cutter.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-ragwon-nets.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-ragwon-deckhand.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-kimchaek-kit.js', './north-moorings.js', './north-ragwon-nets.js']);
  } else if (f === 'public/app-ext/north-ragwon-haul.js') {
    assert.deepEqual(imps, ['./north-ragwon-quay.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-ragwon-vessel.js') {
    assert.deepEqual(imps, ['./north-ragwon-delivery.js', './north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-ragwon-cutter.js', './north-ragwon-deckhand.js', './north-ragwon-nets.js', './north-ragwon-haul.js']);
  } else if (f === 'public/app-ext/north-ragwon-porter.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-ragwon-barrow.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-ragwon-stride.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-ragwon-track.js', './north-ragwon-barrow.js']);
  } else if (f === 'public/app-ext/north-ragwon-delivery.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-ragwon-stride.js', './north-ragwon-barrow.js', './north-ragwon-porter.js']);
  } else if (f === 'public/app-ext/north-ragwon-track.js') {
    assert.deepEqual(imps, ['./north-ragwon-quay.js']);
  } else if (f === 'public/app-ext/north-ragwon-piers.js') {
    assert.deepEqual(imps, ['./north-ragwon-paint.js']);
  } else if (f === 'public/app-ext/north-ragwon-drum.js') {
    assert.deepEqual(imps, ['./north-ragwon-paint.js']);
  } else if (f === 'public/app-ext/north-ragwon-hall.js') {
    assert.deepEqual(imps, ['./north-ragwon-paint.js', './north-ragwon-drum.js']);
  } else if (f === 'public/app-ext/north-pujon-plots.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pujon-pitch.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pujon-house.js') {
    assert.deepEqual(imps, ['./north-pujon-pitch.js']);
  } else if (f === 'public/app-ext/north-pujon-sheds.js') {
    assert.deepEqual(imps, ['./north-pujon-pitch.js']);
  } else if (f === 'public/app-ext/north-pujon-yards.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-pujon-plots.js', './north-pujon-sheds.js', './north-pujon-house.js']);
  } else if (f === 'public/app-ext/north-pujon-paint.js') {
    assert.deepEqual(imps, ['./north-pujon-leaves.js']);
  } else if (f === 'public/app-ext/north-pujon-leaves.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pujon-track.js') {
    assert.deepEqual(imps, ['./north-pujon-paint.js', './north-pujon-plots.js']);
  } else if (f === 'public/app-ext/north-pujon-facades.js') {
    assert.deepEqual(imps, ['./north-pujon-paint.js', './north-pujon-plots.js', './north-pujon-track.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-pujon-gateway.js') {
    assert.deepEqual(imps, ['./north-pujon-paint.js', './north-moorings.js', './north-pujon-track.js']);
  } else if (f === 'public/app-ext/north-pujon-fences.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-pujon-track.js', './north-pujon-paint.js']);
  } else if (f === 'public/app-ext/north-pujon-beds.js') {
    assert.deepEqual(imps, ['./north-pujon-track.js', './north-pujon-paint.js']);
  } else if (f === 'public/app-ext/north-pujon-farm.js') {
    assert.deepEqual(imps, ['./north-pujon-copse.js', './north-pujon-maize.js', './north-pujon-poles.js', './north-pujon-rise.js', './north-pujon-edges.js', './north-pujon-harvest.js', './north-pujon-loading.js', './north-display-kit.js', './north-park-kit.js', './north-pujon-plots.js', './north-pujon-facades.js', './north-pujon-paint.js', './north-pujon-track.js', './north-pujon-gateway.js', './north-pujon-fences.js', './north-pujon-beds.js']);
  } else if (f === 'public/app-ext/north-pujon-cargo.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-pujon-scarf.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-pujon-smock.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js', './north-pujon-scarf.js', './north-pujon-prize.js']);
  } else if (f === 'public/app-ext/north-pujon-rest.js') {
    assert.deepEqual(imps, ['./north-gaepung-cattle.js', './north-gaepung-cart.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-pujon-sorting.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-pujon-harvest.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-gaepung-cattle.js', './north-gaepung-cart.js', './north-pujon-cargo.js', './north-pujon-rest.js', './north-pujon-smock.js', './north-pujon-sorting.js']);
  } else if (f === 'public/app-ext/north-pujon-loading.js') {
    assert.deepEqual(imps, ['./north-pujon-rest.js', './north-pujon-sorting.js', './north-pujon-paint.js', './north-moorings.js', './north-pujon-track.js']);
  } else if (f === 'public/app-ext/north-pujon-prize.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pujon-edges.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-pujon-track.js']);
  } else if (f === 'public/app-ext/north-pujon-rise.js') {
    assert.deepEqual(imps, ['./north-pujon-paint.js', './north-moorings.js', './north-pujon-track.js']);
  } else if (f === 'public/app-ext/north-pujon-poles.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-pujon-track.js']);
  } else if (f === 'public/app-ext/north-pujon-copse.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-pujon-maize.js') {
    assert.deepEqual(imps, ['./north-pujon-plots.js', './north-pujon-paint.js']);
  } else if (f === 'public/app-ext/north-hyoksin-hall.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hyoksin-yards.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-hyoksin-hall.js', './north-hyoksin-entrance.js']);
  } else if (f === 'public/app-ext/north-hyoksin-entrance.js') {
    assert.deepEqual(imps, ['./north-hyoksin-hall.js']);
  } else if (f === 'public/app-ext/north-hyoksin-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hyoksin-clock.js') {
    assert.deepEqual(imps, ['./north-hyoksin-hall.js']);
  } else if (f === 'public/app-ext/north-hyoksin-rhythm.js') {
    assert.deepEqual(imps, ['./north-hyoksin-hall.js', './north-hyoksin-paint.js']);
  } else if (f === 'public/app-ext/north-hyoksin-cladding.js') {
    assert.deepEqual(imps, ['./north-hyoksin-paint.js', './north-hyoksin-hall.js']);
  } else if (f === 'public/app-ext/north-hyoksin-square.js') {
    assert.deepEqual(imps, ['./north-hyoksin-paint.js']);
  } else if (f === 'public/app-ext/north-hyoksin-time.js') {
    assert.deepEqual(imps, ['./north-hyoksin-summer.js', './north-hyoksin-banners.js', './north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-hyoksin-clock.js', './north-hyoksin-flags.js', './north-hyoksin-group.js', './north-hyoksin-moves.js']);
  } else if (f === 'public/app-ext/north-hyoksin-apron.js') {
    assert.deepEqual(imps, ['./north-hyoksin-rail.js', './north-hyoksin-shade.js', './north-display-kit.js', './north-park-kit.js', './north-hyoksin-paint.js', './north-hyoksin-cladding.js', './north-hyoksin-rhythm.js', './north-hyoksin-square.js', './north-hyoksin-time.js']);
  } else if (f === 'public/app-ext/north-hyoksin-face.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-hyoksin-uniform.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js', './north-hyoksin-face.js']);
  } else if (f === 'public/app-ext/north-hyoksin-hem.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-hyoksin-flags.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-hyoksin-bag.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-hyoksin-moves.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-hyoksin-hem.js', './north-hyoksin-flags.js']);
  } else if (f === 'public/app-ext/north-hyoksin-group.js') {
    assert.deepEqual(imps, ['./north-hyoksin-uniform.js', './north-hyoksin-hem.js', './north-hyoksin-flags.js', './north-hyoksin-bag.js']);
  } else if (f === 'public/app-ext/north-hyoksin-shade.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-hyoksin-paint.js']);
  } else if (f === 'public/app-ext/north-hyoksin-rail.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-parked-bike.js', './north-hyoksin-paint.js', './north-hyoksin-hall.js']);
  } else if (f === 'public/app-ext/north-hyoksin-banners.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-hyoksin-summer.js') {
    assert.deepEqual(imps, ['./north-hyoksin-uniform.js']);
  } else if (f === 'public/app-ext/north-jangja-shore.js') {
    assert.deepEqual(imps, ['./north-jangja-paint.js', './north-jangja-berth.js', './north-jangja-stone.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-jangja-people.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-pedestrian.js', './north-jangja-berth.js', './north-jangja-silk.js']);
  } else if (f === 'public/app-ext/north-jangja-flowers.js') {
    assert.deepEqual(imps, ['./north-jangja-berth.js', './north-jangja-benches.js']);
  } else if (f === 'public/app-ext/north-jangja-stone.js') {
    assert.deepEqual(imps, ['./north-jangja-berth.js']);
  } else if (f === 'public/app-ext/north-jangja-benches.js') {
    assert.deepEqual(imps, ['./north-jangja-paint.js', './north-moorings.js', './north-jangja-berth.js']);
  } else if (f === 'public/app-ext/north-jangja-service.js') {
    assert.deepEqual(imps, ['./north-jangja-berth.js', './north-jangja-paint.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-jangja-lines.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-jangja-berth.js', './north-jangja-paint.js']);
  } else if (f === 'public/app-ext/north-jangja-pot.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-jangja-bridge.js') {
    assert.deepEqual(imps, ['./north-jangja-berth.js', './north-moorings.js', './north-jangja-paint.js']);
  } else if (f === 'public/app-ext/north-jangja-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jangja-cabin.js') {
    assert.deepEqual(imps, ['./north-jangja-bridge.js', './north-jangja-berth.js', './north-jangja-paint.js']);
  } else if (f === 'public/app-ext/north-jangja-china.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-jangja-saloon.js') {
    assert.deepEqual(imps, ['./north-jangja-berth.js', './north-jangja-stone.js', './north-jangja-paint.js']);
  } else if (f === 'public/app-ext/north-jangja-pour.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-jangja-dining.js', './north-jangja-place.js', './north-jangja-pot.js', './north-jangja-china.js', './north-jangja-berth.js']);
  } else if (f === 'public/app-ext/north-jangja-bouquet.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-jangja-berth.js']);
  } else if (f === 'public/app-ext/north-jangja-dining.js') {
    assert.deepEqual(imps, ['./north-jangja-berth.js', './north-jangja-paint.js', './north-jangja-bouquet.js']);
  } else if (f === 'public/app-ext/north-jangja-silk.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jangja-rail.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-jangja-berth.js', './north-jangja-stone.js', './north-jangja-paint.js']);
  } else if (f === 'public/app-ext/north-jangja-guests.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-jangja-people.js', './north-jangja-pot.js', './north-jangja-china.js', './north-jangja-dining.js', './north-jangja-berth.js', './north-jangja-pour.js', './north-jangja-place.js']);
  } else if (f === 'public/app-ext/north-jangja-place.js') {
    assert.deepEqual(imps, ['./north-jangja-dining.js', './north-jangja-berth.js', './north-jangja-china.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-jangja-berth.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jangja-terrace.js') {
    assert.deepEqual(imps, ['./north-jangja-stone.js', './north-jangja-berth.js', './north-jangja-paint.js', './north-jangja-rail.js']);
  } else if (f === 'public/app-ext/north-jangja-wall.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-jangja-berth.js', './north-jangja-paint.js', './north-jangja-stone.js']);
  } else if (f === 'public/app-ext/north-jangja-mooring.js') {
    assert.deepEqual(imps, ['./north-fronts.js', './north-rajin-masonry.js', './north-jangja-berth.js', './north-jangja-shell.js']);
  } else if (f === 'public/app-ext/north-jangja-shell.js') {
    assert.deepEqual(imps, ['./north-jangja-berth.js']);
  } else if (f === 'public/app-ext/north-jangja-course.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jangja-stroke.js') {
    assert.deepEqual(imps, ['./north-jangja-course.js']);
  } else if (f === 'public/app-ext/north-jangja-lean.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-jangja-course.js', './north-jangja-stroke.js']);
  } else if (f === 'public/app-ext/north-jangja-boot.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-jangja-knit.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-jangja-coats.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-jangja-knit.js']);
  } else if (f === 'public/app-ext/north-jangja-racers.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-jangja-knit.js', './north-jangja-coats.js', './north-jangja-boot.js']);
  } else if (f === 'public/app-ext/north-jangja-etch.js') {
    assert.deepEqual(imps, ['./north-jangja-course.js']);
  } else if (f === 'public/app-ext/north-jangja-markers.js') {
    assert.deepEqual(imps, ['./north-jangja-course.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-jangja-cheer.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-kimchaek-kit.js', './north-arm-poses.js', './north-jangja-coats.js', './north-jangja-knit.js', './north-jangja-berth.js']);
  } else if (f === 'public/app-ext/north-jangja-frost.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jangja-winter.js') {
    assert.deepEqual(imps, ['./north-jangja-berth.js', './north-jangja-frost.js', './north-jangja-race.js']);
  } else if (f === 'public/app-ext/north-jangja-heat.js') {
    assert.deepEqual(imps, ['./north-jangja-drifts.js', './north-jangja-bench.js', './north-pedestrian.js', './north-rigid-skin.js', './north-display-kit.js', './north-jangja-etch.js', './north-jangja-markers.js', './north-jangja-course.js', './north-jangja-racers.js', './north-jangja-lean.js', './north-jangja-cheer.js']);
  } else if (f === 'public/app-ext/north-jangja-passage.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jangja-race.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-jangja-berth.js', './north-jangja-course.js', './north-jangja-etch.js', './north-jangja-cheer.js', './north-jangja-passage.js', './north-jangja-bench.js', './north-jangja-heat.js', './north-jangja-frost.js']);
  } else if (f === 'public/app-ext/north-jangja-drifts.js') {
    assert.deepEqual(imps, ['./north-jangja-course.js']);
  } else if (f === 'public/app-ext/north-jangja-bench.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-jangja-berth.js', './north-jangja-boot.js']);
  } else if (f === 'public/app-ext/north-sokhyon-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sokhyon-wheels.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-sokhyon-paint.js']);
  } else if (f === 'public/app-ext/north-sokhyon-skirts.js') {
    assert.deepEqual(imps, ['./north-sokhyon-wheels.js', './north-sokhyon-paint.js']);
  } else if (f === 'public/app-ext/north-sokhyon-sides.js') {
    assert.deepEqual(imps, ['./north-sokhyon-paint.js', './north-sokhyon-skirts.js']);
  } else if (f === 'public/app-ext/north-sokhyon-front.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-sokhyon-paint.js']);
  } else if (f === 'public/app-ext/north-sokhyon-lid.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-sokhyon-paint.js']);
  } else if (f === 'public/app-ext/north-sokhyon-inside.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-sokhyon-paint.js']);
  } else if (f === 'public/app-ext/north-sokhyon-wires.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-sokhyon-paint.js']);
  } else if (f === 'public/app-ext/north-sokhyon-stand.js') {
    assert.deepEqual(imps, ['./north-sokhyon-wait.js', './north-sokhyon-bay.js', './north-sokhyon-box.js', './north-display-kit.js', './north-sokhyon-paint.js', './north-sokhyon-wheels.js', './north-sokhyon-skirts.js', './north-sokhyon-front.js', './north-sokhyon-sides.js', './north-sokhyon-lid.js', './north-sokhyon-inside.js', './north-sokhyon-wires.js']);
  } else if (f === 'public/app-ext/north-sokhyon-bay.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sokhyon-wait.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-sokhyon-paint.js']);
  } else if (f === 'public/app-ext/north-sokhyon-box.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jangja-quay.js') {
    assert.deepEqual(imps, ['./north-jangja-winter.js', './north-jangja-benches.js', './north-jangja-flowers.js', './north-jangja-shore.js', './north-jangja-guests.js', './north-jangja-service.js', './north-jangja-dining.js', './north-display-kit.js', './north-park-kit.js', './north-jangja-paint.js', './north-jangja-stone.js', './north-jangja-wall.js', './north-jangja-rail.js', './north-jangja-terrace.js', './north-jangja-saloon.js', './north-jangja-cabin.js', './north-jangja-lines.js']);
  } else if (f === 'public/app-ext/north-onjong-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-onjong-roof.js') {
    assert.deepEqual(imps, ['./north-onjong-plots.js']);
  } else if (f === 'public/app-ext/north-onjong-plots.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-onjong-gables.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-onjong-plots.js', './north-onjong-roof.js']);
  } else if (f === 'public/app-ext/north-onjong-ridges.js') {
    assert.deepEqual(imps, ['./north-onjong-plots.js', './north-onjong-roof.js', './north-onjong-paint.js']);
  } else if (f === 'public/app-ext/north-onjong-joinery.js') {
    assert.deepEqual(imps, ['./north-onjong-plots.js', './north-onjong-paint.js']);
  } else if (f === 'public/app-ext/north-onjong-stairs.js') {
    assert.deepEqual(imps, ['./north-onjong-plots.js', './north-onjong-paint.js']);
  } else if (f === 'public/app-ext/north-onjong-lane.js') {
    assert.deepEqual(imps, ['./north-onjong-laundry.js', './north-onjong-garden.js', './north-onjong-concrete.js', './north-onjong-season.js', './north-onjong-yard.js', './north-onjong-party.js', './north-onjong-court.js', './north-onjong-lorry.js', './north-onjong-walk.js', './north-display-kit.js', './north-park-kit.js', './north-onjong-paint.js', './north-onjong-plots.js', './north-onjong-ridges.js', './north-onjong-joinery.js', './north-onjong-stairs.js']);
  } else if (f === 'public/app-ext/north-onjong-walk.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-onjong-lorry.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-onjong-plots.js', './north-onjong-axle.js', './north-onjong-cab.js', './north-onjong-load.js', './north-onjong-festoon.js']);
  } else if (f === 'public/app-ext/north-onjong-axle.js') {
    assert.deepEqual(imps, ['./north-onjong-plots.js', './north-onjong-paint.js']);
  } else if (f === 'public/app-ext/north-onjong-cab.js') {
    assert.deepEqual(imps, ['./north-onjong-plots.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-onjong-load.js') {
    assert.deepEqual(imps, ['./north-onjong-plots.js', './north-onjong-paint.js', './north-arm-poses.js', './north-kimchaek-kit.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-onjong-festoon.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-onjong-plots.js']);
  } else if (f === 'public/app-ext/north-onjong-court.js') {
    assert.deepEqual(imps, ['./north-onjong-plots.js', './north-onjong-lorry.js']);
  } else if (f === 'public/app-ext/north-onjong-drum.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-onjong-plots.js']);
  } else if (f === 'public/app-ext/north-onjong-dress.js') {
    assert.deepEqual(imps, ['./north-onjong-plots.js', './north-kimchaek-kit.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-onjong-outfit.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-onjong-plots.js', './north-arm-poses.js', './north-pedestrian.js', './north-onjong-drum.js', './north-onjong-dress.js']);
  } else if (f === 'public/app-ext/north-onjong-gesture.js') {
    assert.deepEqual(imps, ['./north-onjong-drum.js']);
  } else if (f === 'public/app-ext/north-onjong-motion.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-onjong-gesture.js', './north-onjong-plots.js']);
  } else if (f === 'public/app-ext/north-onjong-party.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-onjong-outfit.js', './north-onjong-motion.js']);
  } else if (f === 'public/app-ext/north-onjong-yard.js') {
    assert.deepEqual(imps, ['./north-display-kit.js']);
  } else if (f === 'public/app-ext/north-onjong-laundry.js') {
    assert.deepEqual(imps, ['./north-onjong-plots.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-onjong-concrete.js') {
    assert.deepEqual(imps, ['./north-onjong-plots.js', './north-onjong-paint.js']);
  } else if (f === 'public/app-ext/north-onjong-garden.js') {
    assert.deepEqual(imps, ['./north-onjong-concrete.js', './north-onjong-plots.js']);
  } else if (f === 'public/app-ext/north-onjong-season.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-tungam-shoot.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-tungam-paint.js') {
    assert.deepEqual(imps, ['./north-tungam-shoot.js']);
  } else if (f === 'public/app-ext/north-tungam-rows.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-tungam-trail.js') {
    assert.deepEqual(imps, ['./north-tungam-paint.js', './north-tungam-rows.js']);
  } else if (f === 'public/app-ext/north-tungam-hedge.js') {
    assert.deepEqual(imps, ['./north-tungam-rows.js', './north-tungam-paint.js', './north-tungam-shoot.js']);
  } else if (f === 'public/app-ext/north-tungam-tips.js') {
    assert.deepEqual(imps, ['./north-tungam-paint.js', './north-tungam-shoot.js', './north-tungam-hedge.js', './north-tungam-rows.js']);
  } else if (f === 'public/app-ext/north-tungam-flowers.js') {
    assert.deepEqual(imps, ['./north-tungam-shoot.js', './north-tungam-rows.js', './north-tungam-paint.js', './north-tungam-hedge.js']);
  } else if (f === 'public/app-ext/north-tungam-hill.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-tungam-paint.js', './north-tungam-hedge.js', './north-tungam-tips.js', './north-tungam-flowers.js', './north-tungam-edges.js', './north-tungam-break.js', './north-tungam-pick.js', './north-tungam-trail.js']);
  } else if (f === 'public/app-ext/north-tungam-wicker.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-tungam-paint.js', './north-tungam-tips.js']);
  } else if (f === 'public/app-ext/north-tungam-dress.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-moorings.js', './north-tungam-wicker.js']);
  } else if (f === 'public/app-ext/north-tungam-work.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pedestrian.js', './north-arm-poses.js', './north-tungam-dress.js', './north-tungam-wicker.js', './north-tungam-tips.js']);
  } else if (f === 'public/app-ext/north-tungam-motion.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-tungam-dress.js', './north-tungam-hedge.js']);
  } else if (f === 'public/app-ext/north-tungam-pick.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-tungam-work.js', './north-tungam-motion.js']);
  } else if (f === 'public/app-ext/north-tungam-edges.js') {
    assert.deepEqual(imps, ['./north-tungam-hedge.js', './north-tungam-paint.js', './north-tungam-rows.js', './north-tungam-shoot.js']);
  } else if (f === 'public/app-ext/north-tungam-break.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-tungam-paint.js', './north-tungam-wicker.js']);
  } else if (f === 'public/app-ext/north-insam-beds.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-insam-shoot.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-insam-paint.js') {
    assert.deepEqual(imps, ['./north-insam-shoot.js']);
  } else if (f === 'public/app-ext/north-insam-frame.js') {
    assert.deepEqual(imps, ['./north-insam-paint.js', './north-insam-beds.js']);
  } else if (f === 'public/app-ext/north-insam-shade.js') {
    assert.deepEqual(imps, ['./north-insam-paint.js', './north-insam-beds.js', './north-insam-frame.js']);
  } else if (f === 'public/app-ext/north-insam-footway.js') {
    assert.deepEqual(imps, ['./north-insam-paint.js', './north-insam-beds.js']);
  } else if (f === 'public/app-ext/north-insam-soil.js') {
    assert.deepEqual(imps, ['./north-insam-paint.js']);
  } else if (f === 'public/app-ext/north-insam-crop.js') {
    assert.deepEqual(imps, ['./north-insam-paint.js', './north-insam-shoot.js', './north-insam-beds.js']);
  } else if (f === 'public/app-ext/north-insam-plot.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-insam-paint.js', './north-insam-beds.js', './north-insam-porch.js', './north-insam-shade.js', './north-insam-soil.js', './north-insam-footway.js', './north-insam-crop.js', './north-insam-bench.js', './north-insam-wall.js', './north-insam-cycle.js', './north-insam-trees.js', './north-insam-yard.js', './north-insam-visitors.js']);
  } else if (f === 'public/app-ext/north-insam-bays.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-insam-tiles.js') {
    assert.deepEqual(imps, ['./north-insam-bays.js']);
  } else if (f === 'public/app-ext/north-insam-hall.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-insam-bays.js', './north-insam-tiles.js']);
  } else if (f === 'public/app-ext/north-insam-joinery.js') {
    assert.deepEqual(imps, ['./north-insam-bays.js', './north-insam-paint.js']);
  } else if (f === 'public/app-ext/north-insam-battens.js') {
    assert.deepEqual(imps, ['./north-insam-tiles.js', './north-insam-bays.js']);
  } else if (f === 'public/app-ext/north-insam-porch.js') {
    assert.deepEqual(imps, ['./north-insam-bays.js', './north-insam-battens.js', './north-insam-joinery.js']);
  } else if (f === 'public/app-ext/north-insam-roots.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-insam-bays.js']);
  } else if (f === 'public/app-ext/north-insam-wool.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-insam-bays.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-insam-work.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pedestrian.js', './north-arm-poses.js', './north-insam-bays.js', './north-insam-wool.js', './north-insam-roots.js']);
  } else if (f === 'public/app-ext/north-insam-handling.js') {
    assert.deepEqual(imps, ['./north-insam-beds.js']);
  } else if (f === 'public/app-ext/north-insam-motion.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-insam-beds.js', './north-insam-handling.js']);
  } else if (f === 'public/app-ext/north-insam-visitors.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-insam-work.js', './north-insam-beds.js', './north-insam-motion.js']);
  } else if (f === 'public/app-ext/north-insam-trays.js') {
    assert.deepEqual(imps, ['./north-insam-beds.js', './north-insam-paint.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-insam-bench.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-insam-roots.js', './north-insam-paint.js', './north-insam-trays.js', './north-insam-beds.js']);
  } else if (f === 'public/app-ext/north-insam-wall.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-insam-paint.js', './north-insam-beds.js']);
  } else if (f === 'public/app-ext/north-insam-wheels.js') {
    assert.deepEqual(imps, ['./north-insam-beds.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-insam-cycle.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kimchaek-kit.js', './north-insam-beds.js', './north-insam-wheels.js']);
  } else if (f === 'public/app-ext/north-insam-yard.js') {
    assert.deepEqual(imps, ['./north-insam-beds.js', './north-insam-paint.js']);
  } else if (f === 'public/app-ext/north-insam-trees.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-insam-weeds.js', './north-insam-paint.js']);
  } else if (f === 'public/app-ext/north-insam-weeds.js') {
    assert.deepEqual(imps, ['./north-insam-paint.js', './north-insam-shoot.js']);
  } else if (f === 'public/app-ext/north-court-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-court-caps.js') {
    assert.deepEqual(imps, ['./north-court-paint.js']);
  } else if (f === 'public/app-ext/north-court-panels.js') {
    assert.deepEqual(imps, ['./north-court-paint.js', './north-court-caps.js']);
  } else if (f === 'public/app-ext/north-court-batch.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-court-panels.js']);
  } else if (f === 'public/app-ext/north-court-walls.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-court-paint.js', './north-court-batch.js']);
  } else if (f === 'public/app-ext/north-kumgol-blocks.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumgol-glass.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumgol-sashes.js') {
    assert.deepEqual(imps, ['./north-kumgol-glass.js']);
  } else if (f === 'public/app-ext/north-kumgol-paint.js') {
    assert.deepEqual(imps, ['./north-kumgol-glass.js', './north-kumgol-sashes.js']);
  } else if (f === 'public/app-ext/north-kumgol-stone.js') {
    assert.deepEqual(imps, ['./north-kumgol-paint.js', './north-kumgol-blocks.js', './north-kumgol-glass.js']);
  } else if (f === 'public/app-ext/north-kumgol-bays.js') {
    assert.deepEqual(imps, ['./north-kumgol-blocks.js', './north-kumgol-glass.js', './north-kumgol-paint.js']);
  } else if (f === 'public/app-ext/north-kumgol-end.js') {
    assert.deepEqual(imps, ['./north-kumgol-blocks.js', './north-kumgol-bays.js', './north-kumgol-paint.js']);
  } else if (f === 'public/app-ext/north-kumgol-roof.js') {
    assert.deepEqual(imps, ['./north-kumgol-peaks.js', './north-kumgol-blocks.js', './north-kumgol-paint.js']);
  } else if (f === 'public/app-ext/north-kumgol-slope.js') {
    assert.deepEqual(imps, ['./north-kumgol-build.js', './north-kumgol-people.js', './north-display-kit.js', './north-park-kit.js', './north-kumgol-paint.js', './north-kumgol-glass.js']);
  } else if (f === 'public/app-ext/north-kumgol-stairs.js') {
    assert.deepEqual(imps, ['./north-kumgol-blocks.js', './north-kumgol-paint.js']);
  } else if (f === 'public/app-ext/north-kumgol-walk.js') {
    assert.deepEqual(imps, ['./north-kumgol-stairs.js', './north-kumgol-paint.js']);
  } else if (f === 'public/app-ext/north-kumgol-court.js') {
    assert.deepEqual(imps, ['./north-kumgol-paint.js', './north-kumgol-stairs.js']);
  } else if (f === 'public/app-ext/north-kumgol-entry.js') {
    assert.deepEqual(imps, ['./north-kumgol-blocks.js', './north-kumgol-glass.js', './north-kumgol-paint.js']);
  } else if (f === 'public/app-ext/north-kumgol-counter.js') {
    assert.deepEqual(imps, ['./north-kumgol-blocks.js', './north-kumgol-glass.js', './north-kumgol-paint.js']);
  } else if (f === 'public/app-ext/north-kumgol-pavement.js') {
    assert.deepEqual(imps, ['./north-kumgol-blocks.js', './north-kumgol-paint.js']);
  } else if (f === 'public/app-ext/north-kumgol-shop.js') {
    assert.deepEqual(imps, ['./north-kumgol-blocks.js', './north-kumgol-counter.js', './north-kumgol-pavement.js', './north-kumgol-glass.js', './north-kumgol-paint.js']);
  } else if (f === 'public/app-ext/north-kumgol-stand.js') {
    assert.deepEqual(imps, ['./north-kumgol-blocks.js', './north-kumgol-paint.js', './north-kumgol-stock.js']);
  } else if (f === 'public/app-ext/north-kumgol-stock.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumgol-uniform.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-kimchaek-kit.js', './north-kumgol-blocks.js']);
  } else if (f === 'public/app-ext/north-kumgol-work.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pedestrian.js', './north-arm-poses.js', './north-kumgol-blocks.js', './north-kumgol-uniform.js', './north-kumgol-tools.js']);
  } else if (f === 'public/app-ext/north-kumgol-tools.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumgol-chores.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumgol-motion.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-kumgol-blocks.js', './north-kumgol-stand.js', './north-kumgol-chores.js']);
  } else if (f === 'public/app-ext/north-kumgol-people.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-kumgol-work.js', './north-kumgol-stand.js', './north-kumgol-motion.js']);
  } else if (f === 'public/app-ext/north-kumgol-peaks.js') {
    assert.deepEqual(imps, ['./north-kumgol-blocks.js', './north-kumgol-paint.js', './north-kumgol-glass.js']);
  } else if (f === 'public/app-ext/north-kumgol-spruce.js') {
    assert.deepEqual(imps, ['./north-kumgol-paint.js']);
  } else if (f === 'public/app-ext/north-kumgol-border.js') {
    assert.deepEqual(imps, ['./north-kumgol-blocks.js', './north-kumgol-paint.js']);
  } else if (f === 'public/app-ext/north-kumgol-gardens.js') {
    assert.deepEqual(imps, ['./north-kumgol-border.js', './north-kumgol-spruce.js']);
  } else if (f === 'public/app-ext/north-kumgol-build.js') {
    assert.deepEqual(imps, ['./north-kumgol-poles.js', './north-display-kit.js', './north-kumgol-paint.js', './north-kumgol-gardens.js', './north-kumgol-stand.js', './north-kumgol-entry.js', './north-kumgol-shop.js', './north-kumgol-court.js', './north-kumgol-walk.js', './north-kumgol-stairs.js', './north-kumgol-blocks.js', './north-kumgol-stone.js', './north-kumgol-bays.js', './north-kumgol-end.js', './north-kumgol-roof.js']);
  } else if (f === 'public/app-ext/north-kumgol-poles.js') {
    assert.deepEqual(imps, ['./north-kumgol-paint.js', './north-kumgol-glass.js']);
  } else if (f === 'public/app-ext/north-chilbo-mapped.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chilbo-hall.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-chilbo-mapped.js']);
  } else if (f === 'public/app-ext/north-chilbo-paint.js') {
    assert.deepEqual(imps, ['./north-chilbo-sign.js', './north-chilbo-print.js']);
  } else if (f === 'public/app-ext/north-chilbo-roof.js') {
    assert.deepEqual(imps, ['./north-chilbo-paint.js']);
  } else if (f === 'public/app-ext/north-chilbo-houses.js') {
    assert.deepEqual(imps, ['./north-chilbo-paint.js', './north-chilbo-roof.js']);
  } else if (f === 'public/app-ext/north-chilbo-build.js') {
    assert.deepEqual(imps, ['./north-chilbo-beds.js', './north-chilbo-crop.js', './north-display-kit.js', './north-chilbo-paint.js', './north-chilbo-houses.js', './north-chilbo-wall.js', './north-chilbo-porch.js', './north-chilbo-steps.js']);
  } else if (f === 'public/app-ext/north-chilbo-village.js') {
    assert.deepEqual(imps, ['./north-chilbo-build.js', './north-display-kit.js', './north-park-kit.js', './north-chilbo-paint.js']);
  } else if (f === 'public/app-ext/north-chilbo-steps.js') {
    assert.deepEqual(imps, ['./north-chilbo-sign.js', './north-chilbo-paint.js']);
  } else if (f === 'public/app-ext/north-chilbo-porch.js') {
    assert.deepEqual(imps, ['./north-chilbo-paint.js']);
  } else if (f === 'public/app-ext/north-chilbo-wall.js') {
    assert.deepEqual(imps, ['./north-chilbo-paint.js']);
  } else if (f === 'public/app-ext/north-chilbo-print.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chilbo-crop.js') {
    assert.deepEqual(imps, ['./north-chilbo-print.js', './north-chilbo-paint.js']);
  } else if (f === 'public/app-ext/north-chilbo-beds.js') {
    assert.deepEqual(imps, ['./north-chilbo-print.js', './north-chilbo-wall.js']);
  } else if (f === 'public/app-ext/north-chilbo-sign.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chilbo-clay.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chilbo-canvas.js') {
    assert.deepEqual(imps, ['./north-chilbo-twigs.js', './north-chilbo-clay.js']);
  } else if (f === 'public/app-ext/north-chilbo-net.js') {
    assert.deepEqual(imps, ['./north-chilbo-clay.js', './north-chilbo-canvas.js']);
  } else if (f === 'public/app-ext/north-chilbo-bench.js') {
    assert.deepEqual(imps, ['./north-chilbo-canvas.js', './north-chilbo-clay.js']);
  } else if (f === 'public/app-ext/north-chilbo-play.js') {
    assert.deepEqual(imps, ['./north-chilbo-pines.js', './north-chilbo-match.js', './north-display-kit.js', './north-park-kit.js', './north-chilbo-clay.js', './north-chilbo-canvas.js', './north-chilbo-net.js', './north-chilbo-bench.js']);
  } else if (f === 'public/app-ext/north-chilbo-rally.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chilbo-approach.js') {
    assert.deepEqual(imps, ['./north-chilbo-rally.js']);
  } else if (f === 'public/app-ext/north-chilbo-palms.js') {
    assert.deepEqual(imps, ['./north-chilbo-rally.js']);
  } else if (f === 'public/app-ext/north-chilbo-stance.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-chilbo-rally.js', './north-chilbo-palms.js', './north-chilbo-approach.js', './north-chilbo-elbow.js']);
  } else if (f === 'public/app-ext/north-chilbo-shirts.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-chilbo-approach.js']);
  } else if (f === 'public/app-ext/north-chilbo-kit.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-chilbo-approach.js', './north-chilbo-shirts.js']);
  } else if (f === 'public/app-ext/north-chilbo-ball.js') {
    assert.deepEqual(imps, ['./north-chilbo-rally.js']);
  } else if (f === 'public/app-ext/north-chilbo-match.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-chilbo-clay.js', './north-chilbo-rally.js', './north-chilbo-stance.js', './north-chilbo-kit.js', './north-chilbo-ball.js']);
  } else if (f === 'public/app-ext/north-chilbo-pines.js') {
    assert.deepEqual(imps, ['./north-chilbo-twigs.js', './north-kimchaek-kit.js', './north-chilbo-clay.js']);
  } else if (f === 'public/app-ext/north-chilbo-twigs.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chilbo-elbow.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kowon-flats.js') {
    assert.deepEqual(imps, ['./north-kowon-row.js']);
  } else if (f === 'public/app-ext/north-kowon-paint.js') {
    assert.deepEqual(imps, ['./north-kowon-leaves.js', './north-kimchaek-kit.js', './north-kowon-boards.js']);
  } else if (f === 'public/app-ext/north-kowon-walk.js') {
    assert.deepEqual(imps, ['./north-kowon-paint.js']);
  } else if (f === 'public/app-ext/north-jogang-flats.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-jogang-roof.js', './north-jogang-lime.js', './north-jogang-bays.js']);
  } else if (f === 'public/app-ext/north-jogang-bays.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jogang-roof.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jogang-lime.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kowon-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-kowon-row.js', './north-kowon-flats.js']);
  } else if (f === 'public/app-ext/north-kowon-sashes.js') {
    assert.deepEqual(imps, ['./north-kowon-row.js', './north-kowon-flats.js', './north-kowon-paint.js']);
  } else if (f === 'public/app-ext/north-kowon-octagon.js') {
    assert.deepEqual(imps, ['./north-kowon-paint.js']);
  } else if (f === 'public/app-ext/north-kowon-build.js') {
    assert.deepEqual(imps, ['./north-kowon-arcade.js', './north-kowon-lines.js', './north-kowon-kiosk.js', './north-kowon-grove.js', './north-display-kit.js', './north-kowon-row.js', './north-kowon-paint.js', './north-kowon-sashes.js', './north-kowon-doors.js', './north-kowon-landing.js', './north-kowon-display.js', './north-kowon-walk.js']);
  } else if (f === 'public/app-ext/north-kowon-fronts.js') {
    assert.deepEqual(imps, ['./north-kowon-leaves.js', './north-kowon-build.js', './north-display-kit.js', './north-park-kit.js', './north-kowon-paint.js']);
  } else if (f === 'public/app-ext/north-kowon-boards.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kowon-doors.js') {
    assert.deepEqual(imps, ['./north-kowon-boards.js', './north-kowon-paint.js']);
  } else if (f === 'public/app-ext/north-kowon-display.js') {
    assert.deepEqual(imps, ['./north-kowon-octagon.js', './north-kowon-paint.js']);
  } else if (f === 'public/app-ext/north-kowon-row.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kowon-landing.js') {
    assert.deepEqual(imps, ['./north-kowon-paint.js']);
  } else if (f === 'public/app-ext/north-kowon-leaves.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kowon-grove.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-kowon-walk.js', './north-kowon-leaves.js']);
  } else if (f === 'public/app-ext/north-kowon-motif.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kowon-crown.js') {
    assert.deepEqual(imps, ['./north-kowon-motif.js']);
  } else if (f === 'public/app-ext/north-kowon-windows.js') {
    assert.deepEqual(imps, ['./north-kowon-paint.js']);
  } else if (f === 'public/app-ext/north-kowon-kiosk.js') {
    assert.deepEqual(imps, ['./north-kowon-windows.js', './north-kowon-crown.js', './north-kowon-paint.js']);
  } else if (f === 'public/app-ext/north-kowon-arcade.js') {
    assert.deepEqual(imps, ['./north-kowon-paint.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-kowon-lines.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kowon-row.js', './north-kowon-flats.js']);
  } else if (f === 'public/app-ext/north-kowon-chutes.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kowon-court.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kowon-chutes.js', './north-kowon-arch.js', './north-kowon-print.js']);
  } else if (f === 'public/app-ext/north-kowon-arch.js') {
    assert.deepEqual(imps, ['./north-kowon-print.js']);
  } else if (f === 'public/app-ext/north-kowon-print.js') {
    assert.deepEqual(imps, ['./north-kowon-leaves.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-kowon-activity.js') {
    assert.deepEqual(imps, ['./north-kowon-grove.js', './north-kowon-leaves.js', './north-kowon-shade-trees.js', './north-kowon-lane.js', './north-kowon-stand.js', './north-kowon-shade.js', './north-kowon-stool.js', './north-kowon-cart.js', './north-kowon-coolers.js', './north-kowon-walk.js', './north-kowon-court.js', './north-kowon-print.js', './north-display-kit.js', './north-park-kit.js']);
  } else if (f === 'public/app-ext/north-kowon-stool.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-insam-cycle.js', './north-moorings.js', './north-kowon-walk.js']);
  } else if (f === 'public/app-ext/north-kowon-shade.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-kowon-cart.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kowon-print.js']);
  } else if (f === 'public/app-ext/north-kowon-coolers.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kowon-print.js']);
  } else if (f === 'public/app-ext/north-kowon-lane.js') {
    assert.deepEqual(imps, ['./north-kowon-print.js']);
  } else if (f === 'public/app-ext/north-kowon-checked.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-kowon-print.js']);
  } else if (f === 'public/app-ext/north-kowon-vendor.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js', './north-pedestrian.js', './north-kimchaek-kit.js', './north-kowon-checked.js']);
  } else if (f === 'public/app-ext/north-kowon-serve.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-kowon-stand.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-display-kit.js', './north-kowon-serve.js', './north-kowon-vendor.js', './north-kowon-print.js']);
  } else if (f === 'public/app-ext/north-kowon-shade-trees.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-unhung-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js']);
  } else if (f === 'public/app-ext/north-unhung-paper.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-unhung-sprigs.js']);
  } else if (f === 'public/app-ext/north-unhung-sprigs.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unhung-round.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-unhung-paper.js', './north-unhung-palette.js']);
  } else if (f === 'public/app-ext/north-unhung-palette.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unhung-porch.js') {
    assert.deepEqual(imps, ['./north-unhung-paper.js', './north-unhung-palette.js', './north-unhung-round.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-unhung-build.js') {
    assert.deepEqual(imps, ['./north-unhung-rise.js', './north-unhung-beds.js', './north-unhung-seedlings.js', './north-unhung-cover.js', './north-unhung-shed.js', './north-unhung-paving.js', './north-display-kit.js', './north-unhung-porch.js', './north-unhung-paper.js']);
  } else if (f === 'public/app-ext/north-unhung-nursery.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-unhung-build.js', './north-unhung-paper.js']);
  } else if (f === 'public/app-ext/north-unhung-paving.js') {
    assert.deepEqual(imps, ['./north-unhung-palette.js', './north-unhung-paper.js']);
  } else if (f === 'public/app-ext/north-unhung-shed.js') {
    assert.deepEqual(imps, ['./north-unhung-palette.js', './north-unhung-paper.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-unhung-cover.js') {
    assert.deepEqual(imps, ['./north-unhung-paper.js', './north-unhung-palette.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-unhung-beds.js') {
    assert.deepEqual(imps, ['./north-unhung-palette.js', './north-unhung-paving.js', './north-unhung-paper.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-unhung-seedlings.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-unhung-palette.js', './north-unhung-sprigs.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-unhung-rise.js') {
    assert.deepEqual(imps, ['./north-unhung-palette.js', './north-moorings.js', './north-unhung-paper.js']);
  } else if (f === 'public/app-ext/north-unhung-rubber.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-unhung-shoots.js']);
  } else if (f === 'public/app-ext/north-unhung-shoots.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-unhung-pots.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-unhung-rubber.js', './north-unhung-palette.js']);
  } else if (f === 'public/app-ext/north-unhung-marker.js') {
    assert.deepEqual(imps, ['./north-unhung-pots.js', './north-unhung-rubber.js', './north-unhung-palette.js']);
  } else if (f === 'public/app-ext/north-unhung-branches.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-unhung-rubber.js']);
  } else if (f === 'public/app-ext/north-unhung-rows.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kimchaek-kit.js', './north-unhung-pots.js', './north-unhung-marker.js', './north-unhung-branches.js']);
  } else if (f === 'public/app-ext/north-unhung-apron.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js', './north-kimchaek-kit.js', './north-unhung-palette.js']);
  } else if (f === 'public/app-ext/north-unhung-pump.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-unhung-palette.js']);
  } else if (f === 'public/app-ext/north-unhung-water.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-unhung-pump.js', './north-unhung-palette.js']);
  } else if (f === 'public/app-ext/north-unhung-attendant.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-display-kit.js', './north-unhung-water.js', './north-unhung-pump.js', './north-unhung-apron.js', './north-unhung-rubber.js']);
  } else if (f === 'public/app-ext/north-unhung-stock.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-unhung-wing.js', './north-unhung-rows.js', './north-unhung-branches.js', './north-unhung-pots.js', './north-unhung-rubber.js', './north-unhung-attendant.js']);
  } else if (f === 'public/app-ext/north-unhung-wing.js') {
    assert.deepEqual(imps, ['./north-unhung-palette.js', './north-unhung-rubber.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-enamel.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-myongsasimni-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-myongsasimni-enamel.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-finish.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-sail.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-myongsasimni-enamel.js', './north-myongsasimni-finish.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-time.js') {
    assert.deepEqual(imps, ['./north-myongsasimni-enamel.js', './north-myongsasimni-finish.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-entrance.js') {
    assert.deepEqual(imps, ['./north-myongsasimni-enamel.js', './north-myongsasimni-finish.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-plaza.js') {
    assert.deepEqual(imps, ['./north-myongsasimni-beds.js', './north-myongsasimni-enamel.js', './north-myongsasimni-finish.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-concourse.js') {
    assert.deepEqual(imps, ['./north-myongsasimni-margin.js', './north-myongsasimni-sedan.js', './north-myongsasimni-platform.js', './north-myongsasimni-trusses.js', './north-myongsasimni-seats.js', './north-myongsasimni-hall.js', './north-myongsasimni-sail.js', './north-myongsasimni-entrance.js', './north-myongsasimni-plaza.js', './north-myongsasimni-finish.js', './north-myongsasimni-time.js', './north-park-kit.js', './north-display-kit.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-flights.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-myongsasimni-enamel.js', './north-myongsasimni-finish.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-hall.js') {
    assert.deepEqual(imps, ['./north-myongsasimni-finish.js', './north-myongsasimni-flights.js', './north-myongsasimni-enamel.js', './north-myongsasimni-return.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-seats.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-myongsasimni-enamel.js', './north-myongsasimni-finish.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-platform.js') {
    assert.deepEqual(imps, ['./north-myongsasimni-enamel.js', './north-myongsasimni-finish.js', './north-myongsasimni-flights.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-trusses.js') {
    assert.deepEqual(imps, ['./north-myongsasimni-enamel.js', './north-myongsasimni-finish.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-return.js') {
    assert.deepEqual(imps, ['./north-myongsasimni-finish.js', './north-myongsasimni-enamel.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-alloy.js') {
    assert.deepEqual(imps, ['./north-myongsasimni-enamel.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-sedan.js') {
    assert.deepEqual(imps, ['./north-myongsasimni-enamel.js', './north-myongsasimni-alloy.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-beds.js') {
    assert.deepEqual(imps, ['./north-myongsasimni-enamel.js', './north-myongsasimni-finish.js']);
  } else if (f === 'public/app-ext/north-myongsasimni-margin.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-myongsasimni-enamel.js', './north-myongsasimni-finish.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-songgok-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js']);
  } else if (f === 'public/app-ext/north-songgok-palette.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-songgok-trees.js') {
    assert.deepEqual(imps, ['./north-songgok-palette.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-songgok-grove.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-songgok-palette.js', './north-songgok-trees.js']);
  } else if (f === 'public/app-ext/north-songgok-orchard.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-songgok-palette.js', './north-songgok-trees.js', './north-songgok-crew.js', './north-songgok-distance.js', './north-songgok-cases.js', './north-songgok-lorry.js', './north-songgok-grove.js']);
  } else if (f === 'public/app-ext/north-songgok-cases.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-songgok-palette.js']);
  } else if (f === 'public/app-ext/north-songgok-distance.js') {
    assert.deepEqual(imps, ['./north-songgok-palette.js', './north-kimchaek-kit.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-songgok-smock.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-songgok-palette.js']);
  } else if (f === 'public/app-ext/north-songgok-picker.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pedestrian.js', './north-arm-poses.js', './north-songgok-palette.js', './north-songgok-smock.js', './north-songgok-trees.js']);
  } else if (f === 'public/app-ext/north-songgok-motion.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-songgok-palette.js', './north-songgok-cases.js']);
  } else if (f === 'public/app-ext/north-songgok-crew.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-songgok-picker.js', './north-songgok-motion.js']);
  } else if (f === 'public/app-ext/north-songgok-axles.js') {
    assert.deepEqual(imps, ['./north-songgok-palette.js']);
  } else if (f === 'public/app-ext/north-songgok-bonnet.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-songgok-palette.js']);
  } else if (f === 'public/app-ext/north-songgok-cab.js') {
    assert.deepEqual(imps, ['./north-songgok-palette.js', './north-moorings.js', './north-songgok-bonnet.js']);
  } else if (f === 'public/app-ext/north-songgok-flatbed.js') {
    assert.deepEqual(imps, ['./north-songgok-palette.js', './north-songgok-bonnet.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-songgok-lorry.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-songgok-axles.js', './north-songgok-cab.js', './north-songgok-flatbed.js']);
  } else if (f === 'public/app-ext/north-chongjin-edges.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chongjin-platforms.js') {
    assert.deepEqual(imps, ['./north-chongjin-drains.js', './north-chongjin-edges.js', './north-chongjin-yard-paint.js']);
  } else if (f === 'public/app-ext/north-chongjin-yard-paint.js') {
    assert.deepEqual(imps, ['./north-chongjin-beds.js', './north-chongjin-panels.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-chongjin-forecourt.js') {
    assert.deepEqual(imps, ['./north-chongjin-porter.js', './north-chongjin-returns.js', './north-display-kit.js', './north-chongjin-links.js', './north-chongjin-circle.js', './north-chongjin-beds.js', './north-chongjin-shrubs.js', './north-chongjin-flowers.js', './north-chongjin-globes.js', './north-park-kit.js', './north-chongjin-yard-paint.js', './north-chongjin-soda.js', './north-chongjin-shelter.js', './north-chongjin-wayboards.js', './north-chongjin-luggage.js', './north-chongjin-platforms.js']);
  } else if (f === 'public/app-ext/north-chongjin-drains.js') {
    assert.deepEqual(imps, ['./north-chongjin-yard-paint.js']);
  } else if (f === 'public/app-ext/north-kaesong-panels.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kaesong-gantry.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-kaesong-median.js', './north-moorings.js', './north-kaesong-panels.js']);
  } else if (f === 'public/app-ext/north-kaesong-median.js') {
    assert.deepEqual(imps, ['./north-display-kit.js']);
  } else if (f === 'public/app-ext/north-chongjin-wayboards.js') {
    assert.deepEqual(imps, ['./north-chongjin-yard-paint.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-chongjin-handcart.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-chongjin-yard-paint.js']);
  } else if (f === 'public/app-ext/north-chongjin-luggage.js') {
    assert.deepEqual(imps, ['./north-chongjin-footings.js', './north-chongjin-yard-paint.js', './north-moorings.js', './north-chongjin-handcart.js']);
  } else if (f === 'public/app-ext/north-chongjin-scallops.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-chongjin-yard-paint.js']);
  } else if (f === 'public/app-ext/north-chongjin-soda.js') {
    assert.deepEqual(imps, ['./north-chongjin-footings.js', './north-chongjin-scallops.js', './north-chongjin-yard-paint.js']);
  } else if (f === 'public/app-ext/north-chongjin-footings.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chongjin-panels.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chongjin-shelter.js') {
    assert.deepEqual(imps, ['./north-chongjin-panels.js', './north-chongjin-yard-paint.js', './north-chongjin-footings.js', './north-chongjin-luggage.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-chongjin-circle.js') {
    assert.deepEqual(imps, ['./north-chongjin-beds.js', './north-chongjin-yard-paint.js']);
  } else if (f === 'public/app-ext/north-chongjin-globes.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-chongjin-yard-paint.js', './north-chongjin-circle.js']);
  } else if (f === 'public/app-ext/north-chongjin-beds.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chongjin-shrubs.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-chongjin-circle.js', './north-chongjin-beds.js']);
  } else if (f === 'public/app-ext/north-chongjin-flowers.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-chongjin-circle.js', './north-chongjin-beds.js']);
  } else if (f === 'public/app-ext/north-chongjin-links.js') {
    assert.deepEqual(imps, ['./north-chongjin-yard-paint.js', './north-chongjin-circle.js']);
  } else if (f === 'public/app-ext/north-chongjin-circuit.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chongjin-returns.js') {
    assert.deepEqual(imps, ['./north-chongjin-circuit.js', './north-chongjin-yard-paint.js']);
  } else if (f === 'public/app-ext/north-chongjin-rims.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-chongjin-parcel.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js', './north-chongjin-yard-paint.js']);
  } else if (f === 'public/app-ext/north-chongjin-dray.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-chongjin-yard-paint.js', './north-chongjin-parcel.js', './north-chongjin-rims.js']);
  } else if (f === 'public/app-ext/north-chongjin-workday.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pedestrian.js', './north-moorings.js', './north-arm-poses.js', './north-chongjin-yard-paint.js']);
  } else if (f === 'public/app-ext/north-chongjin-kerchief.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js', './north-kimchaek-kit.js', './north-chongjin-yard-paint.js']);
  } else if (f === 'public/app-ext/north-chongjin-outerwear.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-arm-poses.js', './north-chongjin-yard-paint.js', './north-chongjin-kerchief.js', './north-chongjin-workday.js']);
  } else if (f === 'public/app-ext/north-chongjin-stride.js') {
    assert.deepEqual(imps, ['./north-chongjin-circuit.js']);
  } else if (f === 'public/app-ext/north-chongjin-haul.js') {
    assert.deepEqual(imps, ['./north-chongjin-shadows.js', './north-chongjin-circuit.js', './north-chongjin-dray.js', './north-chongjin-rims.js', './north-chongjin-yard-paint.js', './north-chongjin-stride.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-chongjin-rig.js') {
    assert.deepEqual(imps, ['./north-chongjin-shadows.js', './north-display-kit.js', './north-rigid-skin.js', './north-pedestrian.js', './north-chongjin-yard-paint.js', './north-chongjin-rims.js', './north-chongjin-dray.js', './north-chongjin-workday.js', './north-chongjin-outerwear.js']);
  } else if (f === 'public/app-ext/north-chongjin-porter.js') {
    assert.deepEqual(imps, ['./north-chongjin-circuit.js', './north-chongjin-rig.js', './north-chongjin-haul.js']);
  } else if (f === 'public/app-ext/north-chongjin-shadows.js') {
    assert.deepEqual(imps, ['./north-chongjin-yard-paint.js', './north-chongjin-rims.js']);
  } else if (f === 'public/app-ext/north-sabong-windows.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sabong-row.js') {
    assert.deepEqual(imps, ['./north-sabong-windows.js']);
  } else if (f === 'public/app-ext/north-sabong-flats.js') {
    assert.deepEqual(imps, ['./north-sabong-windows.js']);
  } else if (f === 'public/app-ext/north-sabong-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-sabong-flats.js', './north-sabong-row.js']);
  } else if (f === 'public/app-ext/north-sabong-walk.js') {
    assert.deepEqual(imps, ['./north-sabong-prints.js']);
  } else if (f === 'public/app-ext/north-sabong-prints.js') {
    assert.deepEqual(imps, ['./north-sabong-leaves.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-sabong-stop.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-sabong-prints.js', './north-sabong-walk.js', './north-sabong-trees.js', './north-sabong-leaves.js', './north-sabong-beds.js', './north-sabong-ride.js', './north-sabong-bikes.js', './north-sabong-lamps.js', './north-sabong-corner.js', './north-sabong-linen.js', './north-sabong-sills.js', './north-sabong-returns.js', './north-sabong-shops.js', './north-sabong-boards.js']);
  } else if (f === 'public/app-ext/north-sabong-boards.js') {
    assert.deepEqual(imps, ['./north-sabong-prints.js']);
  } else if (f === 'public/app-ext/north-sabong-beds.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-sabong-prints.js']);
  } else if (f === 'public/app-ext/north-sabong-leaves.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-sabong-trees.js') {
    assert.deepEqual(imps, ['./north-sabong-leaves.js', './north-moorings.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-sabong-stock.js') {
    assert.deepEqual(imps, ['./north-sabong-prints.js']);
  } else if (f === 'public/app-ext/north-sabong-shops.js') {
    assert.deepEqual(imps, ['./north-sabong-prints.js', './north-sabong-stock.js']);
  } else if (f === 'public/app-ext/north-sabong-bikes.js') {
    assert.deepEqual(imps, ['./north-insam-wheels.js', './north-kimchaek-kit.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-sabong-circuit.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sabong-roadster.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-sabong-jacket.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-moorings.js', './north-kimchaek-kit.js', './north-pedestrian.js', './north-sabong-roadster.js']);
  } else if (f === 'public/app-ext/north-sabong-pedals.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-sabong-roadster.js', './north-sabong-circuit.js']);
  } else if (f === 'public/app-ext/north-sabong-ride.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-sabong-roadster.js', './north-sabong-jacket.js', './north-sabong-pedals.js', './north-sabong-circuit.js']);
  } else if (f === 'public/app-ext/north-sabong-lamps.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-sabong-prints.js']);
  } else if (f === 'public/app-ext/north-sabong-returns.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-sabong-prints.js']);
  } else if (f === 'public/app-ext/north-sabong-sills.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-sabong-prints.js']);
  } else if (f === 'public/app-ext/north-sabong-linen.js') {
    assert.deepEqual(imps, ['./north-sabong-sills.js']);
  } else if (f === 'public/app-ext/north-sabong-corner.js') {
    assert.deepEqual(imps, ['./north-sabong-prints.js']);
  } else if (f === 'public/app-ext/north-munak-block.js') {
    assert.deepEqual(imps, ['./north-munak-rows.js', './north-homes.js', './north-rajin-masonry.js', './north-munak-render.js']);
  } else if (f === 'public/app-ext/north-munak-rows.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-munak-render.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-munak-lane.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-munak-swatch.js', './north-munak-pasture.js', './north-munak-plot.js', './north-munak-seasons.js']);
  } else if (f === 'public/app-ext/north-munak-swatch.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-munak-leaves.js']);
  } else if (f === 'public/app-ext/north-munak-court.js') {
    assert.deepEqual(imps, ['./north-munak-swatch.js']);
  } else if (f === 'public/app-ext/north-munak-fences.js') {
    assert.deepEqual(imps, ['./north-munak-swatch.js']);
  } else if (f === 'public/app-ext/north-munak-porch.js') {
    assert.deepEqual(imps, ['./north-munak-metal.js', './north-munak-swatch.js', './north-munak-rows.js']);
  } else if (f === 'public/app-ext/north-munak-roof.js') {
    assert.deepEqual(imps, ['./north-munak-cover.js', './north-munak-swatch.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-munak-grazing.js') {
    assert.deepEqual(imps, ['./north-gaepung-cattle.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-munak-pasture.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-munak-visibility.js', './north-munak-coat.js', './north-munak-round.js', './north-munak-carry.js', './north-munak-grazing.js']);
  } else if (f === 'public/app-ext/north-munak-grass.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-munak-swatch.js']);
  } else if (f === 'public/app-ext/north-munak-round.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-munak-sheaves.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-oxen.js', './north-munak-round.js', './north-munak-swatch.js']);
  } else if (f === 'public/app-ext/north-munak-coat.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-kimchaek-kit.js', './north-arm-poses.js', './north-munak-sheaves.js']);
  } else if (f === 'public/app-ext/north-munak-carry.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-munak-round.js', './north-munak-sheaves.js']);
  } else if (f === 'public/app-ext/north-munak-visibility.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-munak-track.js') {
    assert.deepEqual(imps, ['./north-munak-swatch.js']);
  } else if (f === 'public/app-ext/north-munak-crops.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-munak-grass.js', './north-munak-swatch.js']);
  } else if (f === 'public/app-ext/north-munak-seasons.js') {
    assert.deepEqual(imps, ['./north-munak-swatch.js', './north-munak-leaves.js']);
  } else if (f === 'public/app-ext/north-munak-leaves.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-munak-trees.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-munak-leaves.js']);
  } else if (f === 'public/app-ext/north-munak-plot.js') {
    assert.deepEqual(imps, ['./north-munak-grass.js', './north-munak-crops.js', './north-munak-repairs.js', './north-munak-sheaves.js', './north-munak-roof.js', './north-munak-porch.js', './north-munak-fences.js', './north-munak-store.js', './north-munak-track.js', './north-munak-court.js', './north-munak-trees.js']);
  } else if (f === 'public/app-ext/north-munak-landing.js') {
    assert.deepEqual(imps, ['./north-munak-swatch.js']);
  } else if (f === 'public/app-ext/north-munak-store.js') {
    assert.deepEqual(imps, ['./north-munak-sacks.js', './north-munak-landing.js', './north-munak-rows.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-munak-sacks.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-munak-swatch.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-munak-metal.js') {
    assert.deepEqual(imps, ['./north-munak-swatch.js']);
  } else if (f === 'public/app-ext/north-munak-cover.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-munak-swatch.js']);
  } else if (f === 'public/app-ext/north-munak-repairs.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-munak-swatch.js']);
  } else if (f === 'public/app-ext/north-hwangju-apiary.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-hwangju-wax.js', './north-hwangju-canopy.js', './north-hwangju-boxes.js', './north-hwangju-keeper.js', './north-hwangju-flight.js']);
  } else if (f === 'public/app-ext/north-hwangju-wax.js') {
    assert.deepEqual(imps, ['./north-hwangju-pasture.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-hwangju-flight.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-hwangju-wax.js']);
  } else if (f === 'public/app-ext/north-hwangju-boxes.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-hwangju-wax.js']);
  } else if (f === 'public/app-ext/north-hwangju-keeper.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pedestrian.js', './north-arm-poses.js', './north-hwangju-wax.js']);
  } else if (f === 'public/app-ext/north-hwangju-pasture.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-hwangju-canopy.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kimchaek-kit.js', './north-hwangju-pasture.js']);
  } else if (f === 'public/app-ext/north-tongchon-walls.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-tongchon-block.js') {
    assert.deepEqual(imps, ['./north-tongchon-service.js', './north-fronts.js', './north-rajin-masonry.js', './north-tongchon-walls.js']);
  } else if (f === 'public/app-ext/north-tongchon-print.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-tongchon-poplar.js', './north-tongchon-ceramics.js']);
  } else if (f === 'public/app-ext/north-tongchon-ceramics.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-tongchon-frame.js') {
    assert.deepEqual(imps, ['./north-tongchon-walls.js', './north-tongchon-ceramics.js']);
  } else if (f === 'public/app-ext/north-tongchon-doors.js') {
    assert.deepEqual(imps, ['./north-tongchon-print.js', './north-tongchon-ceramics.js']);
  } else if (f === 'public/app-ext/north-tongchon-roof.js') {
    assert.deepEqual(imps, ['./north-tongchon-print.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-tongchon-lane.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-tongchon-print.js', './north-tongchon-boards.js', './north-tongchon-border.js', './north-tongchon-emblem.js', './north-tongchon-walk.js', './north-tongchon-visitors.js', './north-tongchon-poplar.js', './north-tongchon-seasons.js', './north-tongchon-casement.js', './north-tongchon-frame.js', './north-tongchon-roof.js', './north-tongchon-doors.js', './north-tongchon-walls.js']);
  } else if (f === 'public/app-ext/north-tongchon-walk.js') {
    assert.deepEqual(imps, ['./north-tongchon-ceramics.js']);
  } else if (f === 'public/app-ext/north-tongchon-emblem.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-tongchon-walk.js']);
  } else if (f === 'public/app-ext/north-tongchon-boards.js') {
    assert.deepEqual(imps, ['./north-tongchon-print.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-tongchon-border.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-tongchon-bag.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-tongchon-dress.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pedestrian.js', './north-arm-poses.js', './north-tongchon-bag.js']);
  } else if (f === 'public/app-ext/north-tongchon-skirt.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-tongchon-route.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-tongchon-steps.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-tongchon-route.js', './north-tongchon-skirt.js']);
  } else if (f === 'public/app-ext/north-tongchon-visitors.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-rigid-skin.js', './north-pedestrian.js', './north-tongchon-dress.js', './north-tongchon-skirt.js', './north-tongchon-route.js', './north-tongchon-neighbours.js', './north-tongchon-sight.js', './north-tongchon-steps.js']);
  } else if (f === 'public/app-ext/north-tongchon-neighbours.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-pedestrian.js', './north-kimchaek-kit.js', './north-tongchon-dress.js', './north-moorings.js', './north-tongchon-walk.js']);
  } else if (f === 'public/app-ext/north-tongchon-sight.js') {
    assert.deepEqual(imps, ['./north-tongchon-neighbours.js', './north-tongchon-walk.js']);
  } else if (f === 'public/app-ext/north-tongchon-row.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-tongchon-service.js') {
    assert.deepEqual(imps, ['./north-rajin-masonry.js', './north-tongchon-row.js']);
  } else if (f === 'public/app-ext/north-tongchon-balcony.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-tongchon-ceramics.js']);
  } else if (f === 'public/app-ext/north-tongchon-casement.js') {
    assert.deepEqual(imps, ['./north-tongchon-row.js', './north-tongchon-balcony.js']);
  } else if (f === 'public/app-ext/north-tongchon-poplar.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-tongchon-seasons.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-manpo-parts.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-manpo-ruts.js') {
    assert.deepEqual(imps, ['./north-manpo-parts.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-manpo-chassis.js') {
    assert.deepEqual(imps, ['./north-manpo-parts.js', './north-moorings.js', './north-manpo-ruts.js']);
  } else if (f === 'public/app-ext/north-manpo-nose.js') {
    assert.deepEqual(imps, ['./north-manpo-parts.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-manpo-cab.js') {
    assert.deepEqual(imps, ['./north-manpo-parts.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-manpo-tray.js') {
    assert.deepEqual(imps, ['./north-manpo-parts.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-manpo-sacks.js') {
    assert.deepEqual(imps, ['./north-manpo-tray.js', './north-manpo-parts.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-manpo-vessel.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-manpo-parts.js', './north-manpo-tray.js']);
  } else if (f === 'public/app-ext/north-manpo-yard.js') {
    assert.deepEqual(imps, ['./north-manpo-verge.js', './north-manpo-plume.js', './north-display-kit.js', './north-park-kit.js', './north-manpo-parts.js', './north-manpo-chassis.js', './north-manpo-cab.js', './north-manpo-nose.js', './north-manpo-paint.js', './north-manpo-tray.js', './north-manpo-vessel.js', './north-manpo-sacks.js']);
  } else if (f === 'public/app-ext/north-manpo-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-manpo-plume.js') {
    assert.deepEqual(imps, ['./north-manpo-vessel.js']);
  } else if (f === 'public/app-ext/north-manpo-verge.js') {
    assert.deepEqual(imps, ['./north-manpo-parts.js']);
  } else if (f === 'public/app-ext/north-raksan-rows.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-raksan-block.js') {
    assert.deepEqual(imps, ['./north-raksan-rows.js', './north-homes.js', './north-rajin-masonry.js', './north-raksan-house.js']);
  } else if (f === 'public/app-ext/north-raksan-house.js') {
    assert.deepEqual(imps, ['./north-raksan-rows.js']);
  } else if (f === 'public/app-ext/north-raksan-print.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-raksan-net.js', './north-raksan-braids.js', './north-raksan-crowns.js', './north-raksan-soil.js']);
  } else if (f === 'public/app-ext/north-raksan-tiles.js') {
    assert.deepEqual(imps, ['./north-raksan-rows.js']);
  } else if (f === 'public/app-ext/north-raksan-joinery.js') {
    assert.deepEqual(imps, ['./north-raksan-print.js', './north-raksan-rows.js']);
  } else if (f === 'public/app-ext/north-raksan-lane.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-raksan-print.js', './north-raksan-rows.js', './north-raksan-tiles.js', './north-raksan-joinery.js', './north-raksan-harvest.js', './north-raksan-aerials.js', './north-raksan-coast.js', './north-raksan-net.js', './north-raksan-crocks.js', './north-raksan-steps.js', './north-raksan-yards.js', './north-raksan-gates.js', './north-raksan-walls.js', './north-raksan-crowns.js', './north-raksan-seasons.js', './north-raksan-tracks.js', './north-raksan-soil.js']);
  } else if (f === 'public/app-ext/north-raksan-soil.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-raksan-tracks.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-raksan-lines.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-raksan-walls.js') {
    assert.deepEqual(imps, ['./north-raksan-print.js', './north-raksan-lines.js']);
  } else if (f === 'public/app-ext/north-raksan-steps.js') {
    assert.deepEqual(imps, ['./north-raksan-rows.js', './north-raksan-print.js']);
  } else if (f === 'public/app-ext/north-raksan-yards.js') {
    assert.deepEqual(imps, ['./north-raksan-rows.js']);
  } else if (f === 'public/app-ext/north-raksan-gates.js') {
    assert.deepEqual(imps, ['./north-raksan-lines.js', './north-raksan-print.js']);
  } else if (f === 'public/app-ext/north-raksan-aerials.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-raksan-rows.js']);
  } else if (f === 'public/app-ext/north-raksan-crocks.js') {
    assert.deepEqual(imps, ['./north-raksan-rows.js']);
  } else if (f === 'public/app-ext/north-raksan-stack.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-raksan-surf.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-raksan-coast.js') {
    assert.deepEqual(imps, ['./north-park-kit.js', './north-display-kit.js', './north-raksan-print.js', './north-raksan-skiff.js', './north-raksan-cover.js', './north-raksan-stack.js', './north-raksan-strand.js', './north-raksan-beds.js', './north-raksan-surf.js']);
  } else if (f === 'public/app-ext/north-raksan-strand.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-raksan-beds.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-raksan-crowns.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-raksan-seasons.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-raksan-braids.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-raksan-harvest.js') {
    assert.deepEqual(imps, ['./north-raksan-braids.js', './north-raksan-rows.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-raksan-skiff.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-raksan-cover.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-raksan-net.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-riverpark-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js']);
  } else if (f === 'public/app-ext/north-pochon-yard.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pochon-print.js', './north-pochon-houses.js', './north-pochon-court.js', './north-pochon-steps.js', './north-pochon-grove.js', './north-pochon-paving.js']);
  } else if (f === 'public/app-ext/north-pochon-roof.js') {
    assert.deepEqual(imps, ['./north-pochon-print.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-pochon-screens.js') {
    assert.deepEqual(imps, ['./north-pochon-print.js']);
  } else if (f === 'public/app-ext/north-pochon-houses.js') {
    assert.deepEqual(imps, ['./north-pochon-screens.js', './north-pochon-detail.js', './north-pochon-roof.js', './north-pochon-print.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-pochon-court.js') {
    assert.deepEqual(imps, ['./north-pochon-print.js']);
  } else if (f === 'public/app-ext/north-pochon-print.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-pochon-paving.js') {
    assert.deepEqual(imps, ['./north-pochon-print.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-pochon-steps.js') {
    assert.deepEqual(imps, ['./north-pochon-print.js']);
  } else if (f === 'public/app-ext/north-pochon-grove.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pochon-print.js']);
  } else if (f === 'public/app-ext/north-pochon-detail.js') {
    assert.deepEqual(imps, ['./north-pochon-print.js']);
  } else if (f === 'public/app-ext/north-songo-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-songo-doors.js']);
  } else if (f === 'public/app-ext/north-songo-doors.js') {
    assert.deepEqual(imps, ['./north-songo-tiles.js']);
  } else if (f === 'public/app-ext/north-songo-tiles.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-songo-cloth.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-songo-apron.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-songo-cloth.js']);
  } else if (f === 'public/app-ext/north-songo-bags.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-songo-cloth.js']);
  } else if (f === 'public/app-ext/north-songo-grain.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-songo-cloth.js']);
  } else if (f === 'public/app-ext/north-songo-yard.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-songo-cloth.js', './north-songo-crew.js', './north-songo-apron.js', './north-songo-trees.js', './north-songo-wagon.js', './north-songo-stooks.js', './north-songo-drying.js', './north-songo-tracks.js', './north-songo-bags.js', './north-songo-grain.js']);
  } else if (f === 'public/app-ext/north-songo-tracks.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-songo-cloth.js']);
  } else if (f === 'public/app-ext/north-songo-drying.js') {
    assert.deepEqual(imps, ['./north-songo-cloth.js', './north-moorings.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-songo-dress.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-pedestrian.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-songo-motion.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-songo-crew.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-songo-dress.js', './north-songo-motion.js']);
  } else if (f === 'public/app-ext/north-songo-stooks.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-songo-cloth.js']);
  } else if (f === 'public/app-ext/north-songo-tyres.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-songo-wagon.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-songo-tyres.js', './north-songo-stooks.js', './north-songo-cloth.js']);
  } else if (f === 'public/app-ext/north-songo-trees.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-jongju-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-jongju-hall.js']);
  } else if (f === 'public/app-ext/north-jongju-glazing.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jongju-hall.js') {
    assert.deepEqual(imps, ['./north-jongju-glazing.js', './north-jongju-bays.js']);
  } else if (f === 'public/app-ext/north-jongju-bays.js') {
    assert.deepEqual(imps, ['./north-jongju-glazing.js']);
  } else if (f === 'public/app-ext/north-jongju-floor.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-jongju-stone.js']);
  } else if (f === 'public/app-ext/north-jongju-stone.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-kuju-yard.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-kuju-grit.js', './north-kuju-face.js', './north-kuju-stones.js', './north-kuju-hedge.js', './north-kuju-grove.js']);
  } else if (f === 'public/app-ext/north-kuju-grit.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-kuju-face.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-kuju-grit.js']);
  } else if (f === 'public/app-ext/north-kuju-stones.js') {
    assert.deepEqual(imps, ['./north-kuju-grit.js']);
  } else if (f === 'public/app-ext/north-kuju-grove.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-kuju-grit.js']);
  } else if (f === 'public/app-ext/north-kuju-hedge.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-kuju-grit.js']);
  } else if (f === 'public/app-ext/north-jongju-yard.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-jongju-trees.js', './north-jongju-stone.js', './north-jongju-floor.js', './north-jongju-net.js', './north-jongju-seats.js', './north-jongju-planters.js', './north-jongju-drains.js', './north-jongju-lines.js', './north-jongju-match.js']);
  } else if (f === 'public/app-ext/north-jongju-trees.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-jongju-stone.js']);
  } else if (f === 'public/app-ext/north-jongju-net.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-jongju-stone.js']);
  } else if (f === 'public/app-ext/north-jongju-racket.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-jongju-flight.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-jongju-stroke.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-chilbo-elbow.js', './north-jongju-racket.js', './north-jongju-net.js']);
  } else if (f === 'public/app-ext/north-jongju-rally.js') {
    assert.deepEqual(imps, ['./north-jongju-stroke.js', './north-jongju-flight.js']);
  } else if (f === 'public/app-ext/north-jongju-match.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-chilbo-kit.js', './north-jongju-net.js', './north-jongju-stroke.js', './north-jongju-racket.js', './north-jongju-rally.js']);
  } else if (f === 'public/app-ext/north-jongju-seats.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-parked-bike.js', './north-jongju-racket.js']);
  } else if (f === 'public/app-ext/north-jongju-lines.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-jongju-planters.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-jongju-stone.js']);
  } else if (f === 'public/app-ext/north-jongju-drains.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-jongju-stone.js']);
  } else if (f === 'public/app-ext/north-changgwang-block.js') {
    assert.deepEqual(imps, ['./north-fronts.js', './north-rajin-masonry.js', './north-changgwang-plan.js', './north-changgwang-walls.js']);
  } else if (f === 'public/app-ext/north-changgwang-plan.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-changgwang-walls.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-changgwang-yard.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-changgwang-art.js', './north-changgwang-balconies.js', './north-changgwang-shops.js', './north-changgwang-paving.js', './north-changgwang-trees.js', './north-changgwang-curb.js', './north-changgwang-stall.js', './north-changgwang-service.js', './north-changgwang-spill.js', './north-changgwang-hall.js']);
  } else if (f === 'public/app-ext/north-changgwang-art.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-changgwang-balconies.js') {
    assert.deepEqual(imps, ['./north-changgwang-plan.js', './north-changgwang-art.js']);
  } else if (f === 'public/app-ext/north-changgwang-shops.js') {
    assert.deepEqual(imps, ['./north-changgwang-art.js', './north-changgwang-plan.js']);
  } else if (f === 'public/app-ext/north-changgwang-letters.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-changgwang-hall.js') {
    assert.deepEqual(imps, ['./north-changgwang-art.js', './north-changgwang-shops.js', './north-changgwang-letters.js']);
  } else if (f === 'public/app-ext/north-changgwang-paving.js') {
    assert.deepEqual(imps, ['./north-changgwang-art.js']);
  } else if (f === 'public/app-ext/north-changgwang-trees.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-kimchaek-kit.js', './north-changgwang-art.js']);
  } else if (f === 'public/app-ext/north-changgwang-curb.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-changgwang-art.js']);
  } else if (f === 'public/app-ext/north-changgwang-dress.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-kimchaek-kit.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-changgwang-service.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-arm-poses.js', './north-kimchaek-kit.js', './north-changgwang-art.js', './north-changgwang-stall.js', './north-changgwang-dress.js']);
  } else if (f === 'public/app-ext/north-changgwang-stall.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-changgwang-art.js']);
  } else if (f === 'public/app-ext/north-changgwang-spill.js') {
    assert.deepEqual(imps, ['./north-changgwang-art.js']);
  } else if (f === 'public/app-ext/north-phungdok-plans.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-phungdok-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-phungdok-plans.js']);
  } else if (f === 'public/app-ext/north-phungdok-paint.js') {
    assert.deepEqual(imps, ['./north-phungdok-plants.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-phungdok-windows.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-phungdok-house.js') {
    assert.deepEqual(imps, ['./north-phungdok-paint.js', './north-phungdok-eaves.js']);
  } else if (f === 'public/app-ext/north-phungdok-eaves.js') {
    assert.deepEqual(imps, ['./north-phungdok-paint.js']);
  } else if (f === 'public/app-ext/north-phungdok-flats.js') {
    assert.deepEqual(imps, ['./north-phungdok-paint.js']);
  } else if (f === 'public/app-ext/north-phungdok-yard.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-phungdok-plans.js', './north-phungdok-paint.js', './north-phungdok-windows.js', './north-phungdok-house.js', './north-phungdok-flats.js', './north-phungdok-stone.js', './north-phungdok-front.js', './north-phungdok-grove.js', './north-parked-bike.js', './north-phungdok-washing.js', './north-phungdok-furrows.js', './north-phungdok-beds.js', './north-phungdok-clay.js', './north-phungdok-walls.js']);
  } else if (f === 'public/app-ext/north-phungdok-stone.js') {
    assert.deepEqual(imps, ['./north-phungdok-clay.js', './north-phungdok-paint.js']);
  } else if (f === 'public/app-ext/north-phungdok-walls.js') {
    assert.deepEqual(imps, ['./north-phungdok-stone.js', './north-phungdok-paint.js']);
  } else if (f === 'public/app-ext/north-phungdok-clay.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-phungdok-plants.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-phungdok-grove.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-phungdok-plants.js', './north-phungdok-paint.js', './north-phungdok-walls.js']);
  } else if (f === 'public/app-ext/north-phungdok-beds.js') {
    assert.deepEqual(imps, ['./north-phungdok-plants.js', './north-phungdok-paint.js', './north-phungdok-walls.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-phungdok-front.js') {
    assert.deepEqual(imps, ['./north-phungdok-walls.js', './north-phungdok-paint.js']);
  } else if (f === 'public/app-ext/north-phungdok-furrows.js') {
    assert.deepEqual(imps, ['./north-phungdok-plants.js', './north-phungdok-paint.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-phungdok-washing.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-phungdok-plans.js']);
  } else if (f === 'public/app-ext/north-lift-path.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-route.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-tube.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-chair.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-pegae-coats.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-pegae-lift.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-lift-path.js', './north-pegae-chair.js', './north-pegae-coats.js', './north-pegae-route.js']);
  } else if (f === 'public/app-ext/north-pegae-parcels.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-chalet.js') {
    assert.deepEqual(imps, ['./north-pegae-roof.js']);
  } else if (f === 'public/app-ext/north-pegae-lodge.js') {
    assert.deepEqual(imps, ['./north-pegae-roof.js']);
  } else if (f === 'public/app-ext/north-pegae-summit.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-pegae-parcels.js', './north-pegae-chalet.js', './north-pegae-lodge.js']);
  } else if (f === 'public/app-ext/north-pegae-crest.js') {
    assert.deepEqual(imps, ['./north-pegae-grove.js', './north-pegae-stone.js', './north-display-kit.js', './north-park-kit.js', './north-pegae-parcels.js', './north-pegae-chalet.js', './north-pegae-lodge.js', './north-pegae-porch.js']);
  } else if (f === 'public/app-ext/north-pegae-porch.js') {
    assert.deepEqual(imps, ['./north-pegae-turn.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-pegae-turn.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-pegae-stone.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-grove.js') {
    assert.deepEqual(imps, ['./north-pegae-pines.js', './north-pegae-street.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-pegae-lattice.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-pegae-slalom.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-joints.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-binding.js') {
    assert.deepEqual(imps, ['./north-pegae-board.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-pegae-panels.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-racer.js') {
    assert.deepEqual(imps, ['./north-pegae-snow.js', './north-display-kit.js', './north-pegae-joints.js', './north-pegae-panels.js', './north-pegae-binding.js']);
  } else if (f === 'public/app-ext/north-pegae-board.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-outfit.js') {
    assert.deepEqual(imps, ['./north-pegae-snow.js', './north-pegae-racer.js']);
  } else if (f === 'public/app-ext/north-pegae-field.js') {
    assert.deepEqual(imps, ['./north-pegae-board.js', './north-pegae-outfit.js']);
  } else if (f === 'public/app-ext/north-pegae-descent.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pegae-route.js', './north-pegae-slalom.js', './north-pegae-field.js']);
  } else if (f === 'public/app-ext/north-pegae-snow.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-wire.js') {
    assert.deepEqual(imps, ['./north-pegae-lattice.js', './north-pegae-tube.js', './north-pegae-route.js']);
  } else if (f === 'public/app-ext/north-pegae-deck.js') {
    assert.deepEqual(imps, ['./north-pegae-steps.js', './north-pegae-route.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-pegae-roof.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-wings.js') {
    assert.deepEqual(imps, ['./north-pegae-roof.js']);
  } else if (f === 'public/app-ext/north-pegae-lots.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-block.js') {
    assert.deepEqual(imps, ['./north-fronts.js', './north-rajin-masonry.js', './north-pegae-lots.js', './north-pegae-wings.js', './north-pegae-turret.js']);
  } else if (f === 'public/app-ext/north-pegae-turret.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-yard.js') {
    assert.deepEqual(imps, ['./north-pegae-pines.js', './north-pegae-nets.js', './north-pegae-street.js', './north-pegae-paving.js', './north-pegae-racks.js', './north-pegae-print.js', './north-pegae-doors.js', './north-pegae-signs.js', './north-pegae-lights.js', './north-pegae-carpentry.js', './north-lift-path.js', './north-display-kit.js', './north-park-kit.js', './north-pegae-route.js', './north-pegae-wire.js', './north-pegae-deck.js', './north-pegae-lift.js']);
  } else if (f === 'public/app-ext/north-pegae-carpentry.js') {
    assert.deepEqual(imps, ['./north-pegae-lots.js', './north-pegae-wings.js']);
  } else if (f === 'public/app-ext/north-pegae-doors.js') {
    assert.deepEqual(imps, ['./north-pegae-print.js', './north-pegae-tube.js', './north-pegae-lots.js']);
  } else if (f === 'public/app-ext/north-pegae-lights.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-print.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-signs.js') {
    assert.deepEqual(imps, ['./north-pegae-print.js', './north-pegae-route.js']);
  } else if (f === 'public/app-ext/north-pegae-racks.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-pegae-paving.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-pegae-street.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js', './north-pegae-print.js']);
  } else if (f === 'public/app-ext/north-pegae-steps.js') {
    assert.deepEqual(imps, ['./north-pegae-print.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-pegae-nets.js') {
    assert.deepEqual(imps, ['./north-pegae-print.js', './north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-pegae-pines.js') {
    assert.deepEqual(imps, ['./north-pegae-tube.js']);
  } else if (f === 'public/app-ext/north-sasum-hall.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sasum-block.js') {
    assert.deepEqual(imps, ['./north-sasum-row.js', './north-homes.js', './north-rajin-masonry.js', './north-sasum-hall.js']);
  } else if (f === 'public/app-ext/north-sasum-lane.js') {
    assert.deepEqual(imps, ['./north-sasum-bars.js', './north-sasum-pupils.js', './north-sasum-drain.js', './north-sasum-garden.js', './north-sasum-season.js', './north-sasum-stone.js', './north-sasum-bridge.js', './north-sasum-bank.js', './north-display-kit.js', './north-park-kit.js', './north-sasum-print.js', './north-sasum-frames.js', './north-sasum-eaves.js', './north-sasum-yard.js']);
  } else if (f === 'public/app-ext/north-sasum-eaves.js') {
    assert.deepEqual(imps, ['./north-sasum-hall.js']);
  } else if (f === 'public/app-ext/north-sasum-frames.js') {
    assert.deepEqual(imps, ['./north-sasum-hall.js', './north-moorings.js', './north-sasum-print.js']);
  } else if (f === 'public/app-ext/north-sasum-print.js') {
    assert.deepEqual(imps, ['./north-sasum-ochre.js', './north-sasum-sprig.js']);
  } else if (f === 'public/app-ext/north-sasum-yard.js') {
    assert.deepEqual(imps, ['./north-sasum-ochre.js']);
  } else if (f === 'public/app-ext/north-sasum-bridge.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-sasum-yard.js']);
  } else if (f === 'public/app-ext/north-sasum-bank.js') {
    assert.deepEqual(imps, ['./north-sasum-yard.js']);
  } else if (f === 'public/app-ext/north-sasum-stone.js') {
    assert.deepEqual(imps, ['./north-sasum-yard.js']);
  } else if (f === 'public/app-ext/north-sasum-sprig.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-sasum-garden.js') {
    assert.deepEqual(imps, ['./north-sasum-grove.js', './north-kimchaek-kit.js', './north-moorings.js', './north-sasum-sprig.js', './north-sasum-yard.js']);
  } else if (f === 'public/app-ext/north-sasum-season.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sasum-drain.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sasum-pupils.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-sasum-uniform.js', './north-sasum-throw.js', './north-sasum-ball.js', './north-sasum-pass.js', './north-sasum-yard.js']);
  } else if (f === 'public/app-ext/north-sasum-pass.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sasum-uniform.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sasum-ball.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sasum-throw.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-sasum-pass.js', './north-sasum-yard.js']);
  } else if (f === 'public/app-ext/north-sasum-bars.js') {
    assert.deepEqual(imps, ['./north-sasum-yard.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-sasum-ochre.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-sasum-grove.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-sasum-sprig.js']);
  } else if (f === 'public/app-ext/north-sasum-row.js') {
    assert.deepEqual(imps, ['./north-sasum-loggia.js']);
  } else if (f === 'public/app-ext/north-sasum-loggia.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-changsonggak-hall.js') {
    assert.deepEqual(imps, ['./north-changsonggak-roof.js']);
  } else if (f === 'public/app-ext/north-changsonggak-block.js') {
    assert.deepEqual(imps, ['./north-changsonggak-blue.js', './north-homes.js', './north-rajin-masonry.js', './north-changsonggak-hall.js']);
  } else if (f === 'public/app-ext/north-changsonggak-roof.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-changsonggak-caps.js') {
    assert.deepEqual(imps, ['./north-changsonggak-roof.js']);
  } else if (f === 'public/app-ext/north-changsonggak-steps.js') {
    assert.deepEqual(imps, ['./north-changsonggak-hall.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-changsonggak-print.js') {
    assert.deepEqual(imps, ['./north-changsonggak-bloom.js']);
  } else if (f === 'public/app-ext/north-changsonggak-gate.js') {
    assert.deepEqual(imps, ['./north-changsonggak-hall.js', './north-changsonggak-print.js']);
  } else if (f === 'public/app-ext/north-changsonggak-lane.js') {
    assert.deepEqual(imps, ['./north-changsonggak-seller.js', './north-changsonggak-stand.js', './north-changsonggak-grove.js', './north-changsonggak-season.js', './north-changsonggak-paving.js', './north-changsonggak-loggia.js', './north-changsonggak-casement.js', './north-changsonggak-fret.js', './north-changsonggak-crest.js', './north-display-kit.js', './north-park-kit.js', './north-changsonggak-print.js', './north-changsonggak-caps.js', './north-changsonggak-steps.js', './north-changsonggak-gate.js']);
  } else if (f === 'public/app-ext/north-changsonggak-crest.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-changsonggak-roof.js']);
  } else if (f === 'public/app-ext/north-changsonggak-fret.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-changsonggak-blue.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-changsonggak-casement.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-changsonggak-loggia.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-parked-bike.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-changsonggak-paving.js') {
    assert.deepEqual(imps, ['./north-changsonggak-steps.js', './north-changsonggak-hall.js']);
  } else if (f === 'public/app-ext/north-changsonggak-grove.js') {
    assert.deepEqual(imps, ['./north-changsonggak-beds.js', './north-kimchaek-kit.js', './north-moorings.js', './north-changsonggak-bloom.js']);
  } else if (f === 'public/app-ext/north-changsonggak-bloom.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-changsonggak-season.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-changsonggak-stand.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-changsonggak-pantry.js']);
  } else if (f === 'public/app-ext/north-changsonggak-pantry.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-changsonggak-bread.js']);
  } else if (f === 'public/app-ext/north-changsonggak-bread.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-changsonggak-apron.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-changsonggak-seller.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-rigid-skin.js', './north-pedestrian.js', './north-changsonggak-bread.js', './north-changsonggak-apron.js', './north-changsonggak-serve.js']);
  } else if (f === 'public/app-ext/north-changsonggak-serve.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-changsonggak-beds.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumya-lane.js') {
    assert.deepEqual(imps, ['./north-kumya-shelter.js', './north-kumya-trim.js', './north-kumya-verge.js', './north-kumya-plots.js', './north-kumya-paint.js', './north-kumya-season.js', './north-display-kit.js', './north-park-kit.js', './north-kumya-loop.js', './north-kumya-pull.js', './north-kumya-ruts.js']);
  } else if (f === 'public/app-ext/north-kumya-loop.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumya-ruts.js') {
    assert.deepEqual(imps, ['./north-kumya-loop.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-kumya-driver.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-gaepung-handler.js', './north-arm-poses.js', './north-oxen.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-kumya-cart.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-oxen.js', './north-kumya-wheel.js']);
  } else if (f === 'public/app-ext/north-kumya-wheel.js') {
    assert.deepEqual(imps, ['./north-kumya-draw.js', './north-oxen.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-kumya-axle.js') {
    assert.deepEqual(imps, ['./north-kumya-draw.js']);
  } else if (f === 'public/app-ext/north-kumya-draw.js') {
    assert.deepEqual(imps, ['./north-kumya-loop.js']);
  } else if (f === 'public/app-ext/north-kumya-pull.js') {
    assert.deepEqual(imps, ['./north-gaepung-cattle.js', './north-gaepung-gait.js', './north-gaepung-lead.js', './north-display-kit.js', './north-pedestrian.js', './north-rigid-skin.js', './north-kumya-cart.js', './north-kumya-axle.js', './north-kumya-loop.js', './north-kumya-driver.js', './north-kumya-plant.js']);
  } else if (f === 'public/app-ext/north-kumya-plant.js') {
    assert.deepEqual(imps, ['./north-kumya-loop.js', './north-pedestrian.js', './north-gaepung-cattle.js', './north-gaepung-handler.js']);
  } else if (f === 'public/app-ext/north-kumya-season.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumya-blade.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumya-paint.js') {
    assert.deepEqual(imps, ['./north-kumya-screen.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-kumya-plots.js') {
    assert.deepEqual(imps, ['./north-kumya-blade.js', './north-kumya-paint.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-kumya-verge.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-kumya-paint.js']);
  } else if (f === 'public/app-ext/north-kumya-home.js') {
    assert.deepEqual(imps, ['./north-kumya-yard.js', './north-kumya-roof.js']);
  } else if (f === 'public/app-ext/north-kumya-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-kumya-rows.js', './north-kumya-home.js']);
  } else if (f === 'public/app-ext/north-kumya-rows.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumya-roof.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumya-yard.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumya-screen.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kumya-trim.js') {
    assert.deepEqual(imps, ['./north-kumya-porch.js', './north-kumya-rows.js', './north-kumya-yard.js', './north-kumya-screen.js']);
  } else if (f === 'public/app-ext/north-kumya-porch.js') {
    assert.deepEqual(imps, ['./north-kumya-paint.js']);
  } else if (f === 'public/app-ext/north-kumya-shelter.js') {
    assert.deepEqual(imps, ['./north-kumya-thatch.js', './north-kimchaek-kit.js', './north-kumya-paint.js']);
  } else if (f === 'public/app-ext/north-kumya-thatch.js') {
    assert.deepEqual(imps, ['./north-kumya-paint.js']);
  } else if (f === 'public/app-ext/north-sunchon-rows.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sunchon-house.js') {
    assert.deepEqual(imps, ['./north-sunchon-rows.js']);
  } else if (f === 'public/app-ext/north-sunchon-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-sunchon-rows.js', './north-sunchon-house.js']);
  } else if (f === 'public/app-ext/north-sunchon-lane.js') {
    assert.deepEqual(imps, ['./north-sunchon-breeze.js', './north-sunchon-season.js', './north-sunchon-yard.js', './north-display-kit.js', './north-park-kit.js', './north-sunchon-rows.js', './north-sunchon-ink.js', './north-sunchon-join.js', './north-sunchon-ridge.js']);
  } else if (f === 'public/app-ext/north-sunchon-ridge.js') {
    assert.deepEqual(imps, ['./north-sunchon-ink.js']);
  } else if (f === 'public/app-ext/north-sunchon-ink.js') {
    assert.deepEqual(imps, ['./north-sunchon-leaves.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-sunchon-join.js') {
    assert.deepEqual(imps, ['./north-sunchon-ink.js', './north-sunchon-rows.js']);
  } else if (f === 'public/app-ext/north-sunchon-fence.js') {
    assert.deepEqual(imps, ['./north-sunchon-ink.js']);
  } else if (f === 'public/app-ext/north-sunchon-yard.js') {
    assert.deepEqual(imps, ['./north-sunchon-drying.js', './north-sunchon-jars.js', './north-sunchon-courts.js', './north-sunchon-vines.js', './north-sunchon-wires.js', './north-display-kit.js', './north-park-kit.js', './north-sunchon-ink.js', './north-sunchon-fence.js']);
  } else if (f === 'public/app-ext/north-sunchon-wires.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sunchon-leaves.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-sunchon-vines.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-sunchon-leaves.js']);
  } else if (f === 'public/app-ext/north-sunchon-season.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sunchon-courts.js') {
    assert.deepEqual(imps, ['./north-parked-bike.js']);
  } else if (f === 'public/app-ext/north-sunchon-jars.js') {
    assert.deepEqual(imps, ['./north-sunchon-ink.js']);
  } else if (f === 'public/app-ext/north-sunchon-drying.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-sunchon-breeze.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-mart-form.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-mart-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-mart-form.js', './north-mart-street.js', './north-mart-returns.js']);
  } else if (f === 'public/app-ext/north-mart-returns.js') {
    assert.deepEqual(imps, ['./north-rajin-masonry.js', './north-mart-form.js']);
  } else if (f === 'public/app-ext/north-mart-street.js') {
    assert.deepEqual(imps, ['./north-mart-form.js', './north-mart-glass.js']);
  } else if (f === 'public/app-ext/north-mart-glass.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-mart-letters.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-mart-stairs.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-mart-form.js']);
  } else if (f === 'public/app-ext/north-mart-cabinet.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-mart-ink.js']);
  } else if (f === 'public/app-ext/north-mart-lights.js') {
    assert.deepEqual(imps, ['./north-mart-form.js', './north-kimchaek-kit.js', './north-moorings.js', './north-mart-ink.js']);
  } else if (f === 'public/app-ext/north-mart-goods.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-kimchaek-kit.js', './north-mart-ink.js']);
  } else if (f === 'public/app-ext/north-mart-ink.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-mart-trade.js') {
    assert.deepEqual(imps, ['./north-mart-exchange.js']);
  } else if (f === 'public/app-ext/north-mart-room.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-mart-stairs.js', './north-mart-form.js', './north-mart-paving.js', './north-mart-cart.js', './north-mart-letters.js', './north-mart-clothing.js', './north-mart-cabinet.js', './north-mart-goods.js', './north-mart-ink.js', './north-mart-lights.js', './north-mart-queue.js', './north-mart-arms.js', './north-mart-exchange.js', './north-mart-trade.js']);
  } else if (f === 'public/app-ext/north-mart-arms.js') {
    assert.deepEqual(imps, ['./north-mart-goods.js', './north-mart-coats.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-mart-exchange.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js', './north-mart-cabinet.js']);
  } else if (f === 'public/app-ext/north-mart-queue.js') {
    assert.deepEqual(imps, ['./north-mart-cart.js', './north-kimchaek-kit.js', './north-moorings.js', './north-arm-poses.js', './north-mart-exchange.js', './north-mart-coats.js', './north-mart-cabinet.js']);
  } else if (f === 'public/app-ext/north-mart-coats.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-moorings.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-mart-clothing.js') {
    assert.deepEqual(imps, ['./north-mart-cabinet.js', './north-moorings.js', './north-kimchaek-kit.js', './north-mart-ink.js']);
  } else if (f === 'public/app-ext/north-mart-cart.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-arm-poses.js', './north-mart-ink.js']);
  } else if (f === 'public/app-ext/north-mart-paving.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-mart-ink.js', './north-mart-form.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-chonsam-rows.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chonsam-fence.js') {
    assert.deepEqual(imps, ['./north-chonsam-rows.js', './north-chonsam-ink.js']);
  } else if (f === 'public/app-ext/north-chonsam-block.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-chonsam-rows.js', './north-chonsam-house.js']);
  } else if (f === 'public/app-ext/north-chonsam-lane.js') {
    assert.deepEqual(imps, ['./north-chonsam-shelter.js', './north-chonsam-yard.js', './north-chonsam-pair.js', './north-chonsam-twigs.js', './north-chonsam-season.js', './north-chonsam-orchard.js', './north-chonsam-slope.js', './north-chonsam-fence.js', './north-display-kit.js', './north-park-kit.js', './north-chonsam-rows.js', './north-chonsam-ink.js', './north-chonsam-tiles.js', './north-chonsam-join.js']);
  } else if (f === 'public/app-ext/north-chonsam-orchard.js') {
    assert.deepEqual(imps, ['./north-chonsam-shade.js', './north-kimchaek-kit.js', './north-arm-poses.js', './north-moorings.js', './north-chonsam-rows.js', './north-chonsam-twigs.js']);
  } else if (f === 'public/app-ext/north-chonsam-twigs.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-chonsam-season.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chonsam-tiles.js') {
    assert.deepEqual(imps, ['./north-chonsam-ink.js', './north-chonsam-rows.js']);
  } else if (f === 'public/app-ext/north-chonsam-slope.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-chonsam-rows.js']);
  } else if (f === 'public/app-ext/north-chonsam-join.js') {
    assert.deepEqual(imps, ['./north-chonsam-rows.js', './north-chonsam-ink.js']);
  } else if (f === 'public/app-ext/north-chonsam-house.js') {
    assert.deepEqual(imps, ['./north-chonsam-rows.js']);
  } else if (f === 'public/app-ext/north-chonsam-fruit.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-chonsam-ink.js') {
    assert.deepEqual(imps, ['./north-chonsam-soil.js', './north-chonsam-twigs.js', './north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-chonsam-picker.js') {
    assert.deepEqual(imps, ['./north-arm-poses.js', './north-kimchaek-kit.js', './north-moorings.js', './north-chonsam-hamper.js', './north-chonsam-bonnet.js']);
  } else if (f === 'public/app-ext/north-chonsam-bonnet.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-chonsam-hamper.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-chonsam-fruit.js']);
  } else if (f === 'public/app-ext/north-chonsam-grip.js') {
    assert.deepEqual(imps, ['./north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-chonsam-pair.js') {
    assert.deepEqual(imps, ['./north-chonsam-picker.js', './north-chonsam-grip.js', './north-chonsam-fruit.js', './north-chonsam-slope.js']);
  } else if (f === 'public/app-ext/north-chonsam-soil.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js']);
  } else if (f === 'public/app-ext/north-chonsam-yard.js') {
    assert.deepEqual(imps, ['./north-insam-cycle.js', './north-kimchaek-kit.js', './north-chonsam-soil.js', './north-chonsam-rows.js']);
  } else if (f === 'public/app-ext/north-chonsam-shade.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-moorings.js', './north-arm-poses.js']);
  } else if (f === 'public/app-ext/north-chonsam-wings.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-chonsam-shelter.js') {
    assert.deepEqual(imps, ['./north-chonsam-parcel.js', './north-moorings.js', './north-chonsam-wings.js']);
  } else if (f === 'public/app-ext/north-chonsam-parcel.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-apple-picker.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-moorings.js', './north-arm-poses.js', './north-pedestrian.js']);
  } else if (f === 'public/app-ext/north-musan-centre.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-musan-print.js', './north-musan-round.js', './north-musan-doors.js', './north-musan-roofs.js', './north-musan-square.js', './north-musan-gift.js', './north-musan-shop.js', './north-musan-bins.js', './north-musan-cinema.js', './north-musan-stands.js', './north-musan-grove.js']);
  } else if (f === 'public/app-ext/north-musan-print.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-musan-round.js') {
    assert.deepEqual(imps, ['./north-musan-print.js']);
  } else if (f === 'public/app-ext/north-musan-doors.js') {
    assert.deepEqual(imps, ['./north-musan-print.js']);
  } else if (f === 'public/app-ext/north-musan-roofs.js') {
    assert.deepEqual(imps, ['./north-musan-print.js']);
  } else if (f === 'public/app-ext/north-musan-square.js') {
    assert.deepEqual(imps, ['./north-musan-print.js']);
  } else if (f === 'public/app-ext/north-musan-stands.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-musan-print.js']);
  } else if (f === 'public/app-ext/north-musan-grove.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-musan-cinema.js') {
    assert.deepEqual(imps, ['./north-musan-print.js']);
  } else if (f === 'public/app-ext/north-musan-shop.js') {
    assert.deepEqual(imps, ['./north-musan-print.js']);
  } else if (f === 'public/app-ext/north-musan-bins.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-musan-family.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-pedestrian.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-musan-gift.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-arm-poses.js', './north-musan-family.js']);
  } else if (f === 'public/app-ext/north-musan-stalls.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-musan-paint.js', './north-musan-yard.js', './north-musan-barrow.js', './north-musan-goods.js', './north-musan-vendor.js']);
  } else if (f === 'public/app-ext/north-musan-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-musan-goods.js') {
    assert.deepEqual(imps, ['./north-musan-paint.js']);
  } else if (f === 'public/app-ext/north-musan-yard.js') {
    assert.deepEqual(imps, ['./north-musan-paint.js']);
  } else if (f === 'public/app-ext/north-musan-vendor.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-kimchaek-kit.js', './north-arm-poses.js', './north-pedestrian.js', './north-musan-buyer.js']);
  } else if (f === 'public/app-ext/north-musan-buyer.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-pedestrian.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-musan-barrow.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-musan-paint.js']);
  } else if (f === 'public/app-ext/north-musu-fuel.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-musu-grain.js', './north-musu-coal.js', './north-musu-rack.js', './north-musu-apron.js', './north-musu-rear.js', './north-musu-press.js']);
  } else if (f === 'public/app-ext/north-musu-grain.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-musu-rack.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-musu-grain.js']);
  } else if (f === 'public/app-ext/north-musu-press.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-musu-grain.js']);
  } else if (f === 'public/app-ext/north-musu-coal.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-musu-grain.js']);
  } else if (f === 'public/app-ext/north-musu-rear.js') {
    assert.deepEqual(imps, ['./north-musu-grain.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-musu-apron.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-musu-grain.js']);
  } else if (f === 'public/app-ext/north-musu.js' || f === 'public/app-ext/north-hadan.js' ||
             f === 'public/app-ext/north-wihwa.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-moorings.js', './north-arm-poses.js', './north-pedestrian.js', './north-sinuiju-kit.js']);
  } else if (f === 'public/app-ext/vehicle-fx.js') {
    // Effects and sounds read the positions of moving things from one public sibling.
    assert.deepEqual(imps, ['./scene-movers.js']);
  } else if (f === 'public/app-ext/north-eojeok.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-eojeok-print.js', './north-eojeok-roofs.js', './north-eojeok-flats.js', './north-eojeok-bays.js', './north-eojeok-cycle.js', './north-eojeok-pump.js', './north-eojeok-verge.js', './north-eojeok-grounds.js']);
  } else if (f === 'public/app-ext/north-eojeok-print.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-eojeok-roofs.js') {
    assert.deepEqual(imps, ['./north-eojeok-print.js']);
  } else if (f === 'public/app-ext/north-eojeok-flats.js') {
    assert.deepEqual(imps, ['./north-eojeok-print.js']);
  } else if (f === 'public/app-ext/north-eojeok-bays.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-eojeok-print.js']);
  } else if (f === 'public/app-ext/north-eojeok-grounds.js') {
    assert.deepEqual(imps, ['./north-eojeok-print.js']);
  } else if (f === 'public/app-ext/north-eojeok-verge.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-eojeok-cycle.js') {
    assert.deepEqual(imps, ['./north-parked-bike.js', './north-arm-poses.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-eojeok-tailor.js') {
    assert.deepEqual(imps, ['./north-kimchaek-kit.js', './north-arm-poses.js', './north-pedestrian.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-eojeok-pump.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-moorings.js', './north-eojeok-tailor.js', './north-eojeok-cycle.js']);
  } else if (f === 'public/app-ext/north-sindo.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-sindo-paint.js', './north-sindo-yard.js', './north-sindo-stacks.js', './north-sindo-stands.js', './north-sindo-aprons.js', './north-sindo-canal.js']);
  } else if (f === 'public/app-ext/north-sindo-canal.js') {
    assert.deepEqual(imps, ['./north-moorings.js', './north-sindo-paint.js']);
  } else if (f === 'public/app-ext/north-sindo-stands.js') {
    assert.deepEqual(imps, ['./north-sindo-paint.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-sindo-stacks.js') {
    assert.deepEqual(imps, ['./north-sindo-paint.js', './north-moorings.js']);
  } else if (f === 'public/app-ext/north-sindo-paint.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-sindo-yard.js') {
    assert.deepEqual(imps, ['./north-sindo-tractor.js', './north-moorings.js', './north-sindo-paint.js']);
  } else if (f === 'public/app-ext/north-sindo-tractor.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-sindo-aprons.js') {
    assert.deepEqual(imps, ['./north-sindo-paint.js']);
  } else if (f === 'public/app-ext/north-ryongrim-block.js') {
    assert.deepEqual(imps, ['./north-ryongrim-path.js', './north-ryongrim-bank.js', './north-homes.js', './north-rajin-masonry.js', './north-ryongrim-side.js', './north-ryongrim-loggia.js', './north-ryongrim-entry.js', './north-ryongrim-sill.js', './north-ryongrim-peak.js', './north-ryongrim-roof.js', './north-ryongrim-contact.js']);
  } else if (f === 'public/app-ext/north-ryongrim-side.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-ryongrim-loggia.js') {
    assert.deepEqual(imps, ['./north-ryongrim-glass.js']);
  } else if (f === 'public/app-ext/north-ryongrim-entry.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-ryongrim-sill.js') {
    assert.deepEqual(imps, ['./north-ryongrim-glass.js']);
  } else if (f === 'public/app-ext/north-ryongrim-peak.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-ryongrim-roof.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-ryongrim-contact.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-ryongrim-glass.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-ryongrim-path.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-ryongrim-bank.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kangbuk-survey.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kangbuk-block.js') {
    assert.deepEqual(imps, ['./north-kangbuk-earth.js', './north-kangbuk-store.js', './north-kangbuk-edge.js', './north-homes.js', './north-rajin-masonry.js', './north-kangbuk-survey.js', './north-kangbuk-roof.js']);
  } else if (f === 'public/app-ext/north-kangbuk-roof.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kangbuk-edge.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kangbuk-ink.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kangbuk-sheet.js') {
    assert.deepEqual(imps, ['./north-kangbuk-ink.js', './north-kangbuk-roof.js']);
  } else if (f === 'public/app-ext/north-kangbuk-casement.js') {
    assert.deepEqual(imps, ['./north-kangbuk-ink.js']);
  } else if (f === 'public/app-ext/north-kangbuk-screen.js') {
    assert.deepEqual(imps, ['./north-kangbuk-edge.js', './north-kangbuk-ink.js']);
  } else if (f === 'public/app-ext/north-kangbuk-plaster.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kangbuk-court.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js', './north-kangbuk-ink.js', './north-kangbuk-sheet.js', './north-kangbuk-yard.js', './north-kangbuk-casement.js', './north-kangbuk-plaster.js']);
  } else if (f === 'public/app-ext/north-kangbuk-earth.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kangbuk-store.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kangbuk-pack.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-kangbuk-yard.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-pedestrian.js', './north-kangbuk-screen.js', './north-kangbuk-pack.js']);
  } else if (f === 'public/app-ext/north-suyang-row.js') {
    assert.deepEqual(imps, ['./north-homes.js', './north-rajin-masonry.js', './north-suyang-tile.js', './north-suyang-windows.js', './north-suyang-bracket.js', './north-suyang-louvre.js', './north-suyang-poles.js', './north-suyang-stepthrough.js']);
  } else if (f === 'public/app-ext/north-suyang-tile.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-suyang-windows.js') {
    assert.deepEqual(imps, ['./north-suyang-jambs.js']);
  } else if (f === 'public/app-ext/north-suyang-bracket.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-suyang-stepthrough.js') {
    assert.deepEqual(imps, ['./north-suyang-rims.js']);
  } else if (f === 'public/app-ext/north-suyang-rims.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-suyang-jambs.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-suyang-louvre.js') {
    assert.deepEqual(imps, ['./north-suyang-rims.js']);
  } else if (f === 'public/app-ext/north-suyang-poles.js') {
    assert.deepEqual(imps, ['./north-suyang-rims.js']);
  } else if (f === 'public/app-ext/north-haeju-steps.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-haeju-hotel.js', './north-park-kit.js']);
  } else if (f === 'public/app-ext/north-windbreaks.js') {
    assert.deepEqual(imps, ['./north-belt-sprays.js', './north-belt-wood.js', './north-display-kit.js']);
  } else if (f === 'public/app-ext/north-belt-wood.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-belt-sprays.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-park-kit.js') {
    assert.deepEqual(imps, []);
    assert.equal(typeof (await import('../public/app-ext/north-park-kit.js')).parkMesh, 'function');
  } else if (f === 'public/app-ext/north-taebong.js' || f === 'public/app-ext/north-reading-walk.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-park-kit.js']);
  } else if (/^public\/app-ext\/north-(kiosks|posters|cycle-parking|postboxes|koryo-map|chimchon|furrows|gyenam|yard|kitchen-gardens|kosan|beach|migok|chongjin-lake|jungphyong-green|chongbong|ryonpho-gardens|manpo|haean|majon-beach)\.js$/.test(f)) {
    // Share the compact geometry and rotated footprint builders.
    const expected = ['./north-display-kit.js'];
    if (f.endsWith('/north-kiosks.js')) expected.push('./north-arm-poses.js', './north-moorings.js', './north-kimchaek-kit.js');
    if (f.endsWith('/north-koryo-map.js')) expected.push('./north-map-letters.js');
    assert.deepEqual(imps, expected);
    const kit = await import('../public/app-ext/north-display-kit.js');
    assert.equal(typeof kit.workshop, 'function');
    assert.equal(typeof kit.plotHeight, 'function');
    assert.equal(typeof kit.footprint, 'function');
  } else if (/^public\/app-ext\/north-(bipa-pier|rajin-landing|hyesan-handcarts)\.js$/.test(f)) {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-moorings.js']);
    const kit=await import('../public/app-ext/north-moorings.js');
    assert.equal(typeof kit.rod, 'function');
    assert.equal(typeof kit.ring, 'function');
  } else if (f === 'public/app-ext/north-grain-paint.js') {
    assert.deepEqual(imps, ['./north-grain-dirt.js']);
  } else if (f === 'public/app-ext/north-grain-forms.js') {
    assert.deepEqual(imps, ['./north-grain-paint.js']);
  } else if (f === 'public/app-ext/north-grain-loose.js') {
    assert.deepEqual(imps, ['./north-grain-paint.js', './north-grain-forms.js']);
  } else if (f === 'public/app-ext/north-grain-tools.js') {
    assert.deepEqual(imps, ['./north-grain-paint.js', './north-grain-forms.js']);
  } else if (f === 'public/app-ext/north-grain-models.js') {
    assert.deepEqual(imps, ['./north-grain-dirt.js', './north-display-kit.js', './north-parked-bike.js', './north-grain-paint.js', './north-grain-forms.js', './north-grain-tools.js', './north-grain-loose.js']);
  } else if (f === 'public/app-ext/north-grain-soil.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-grain-yards.js') {
    assert.deepEqual(imps, ['./north-display-kit.js', './north-grain-paint.js', './north-grain-models.js', './north-grain-soil.js']);
  } else if (f === 'public/app-ext/north-grain-dirt.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-parked-bike.js') {
    assert.deepEqual(imps, ['./north-moorings.js']);
  } else if (f === 'public/app-ext/north-rajin-yards.js' || f === 'public/app-ext/north-haeju-square.js') {
    const parts=['./north-display-kit.js'];
    if(f.endsWith('yards.js'))parts.push('./north-moorings.js');
    parts.push('./north-parked-bike.js');
    if(f.endsWith('yards.js'))parts.push('./north-rajin-catch.js','./north-rajin-drying.js');
    if(f.endsWith('square.js'))parts.push('./north-park-kit.js');
    assert.deepEqual(imps, parts);
    assert.equal(typeof (await import('../public/app-ext/north-parked-bike.js')).bicycle, 'function');
  } else if (f === 'public/app-ext/north-seafood.js') {
    // The counter uses the two-person stall format and a rotated footprint.
    assert.deepEqual(imps, ['./north-fair.js', './north-display-kit.js']);
    assert.equal(typeof (await import('../public/app-ext/north-fair.js')).decodeKiosk, 'function');
    assert.equal(typeof (await import('../public/app-ext/north-display-kit.js')).footprint, 'function');
  } else if (f === 'public/app-ext/north-pohang.js' || f === 'public/app-ext/north-jangchon.js' ||
             f === 'public/app-ext/north-haeju-hotel.js' ||
             f === 'public/app-ext/north-musan-market.js' ||
             f === 'public/app-ext/north-majon.js' ||
             f === 'public/app-ext/north-namyang-roofs.js' ||
             f === 'public/app-ext/north-tanchon.js' ||
             f === 'public/app-ext/north-songhak.js' || f === 'public/app-ext/north-rajin-homes.js' ||
             f === 'public/app-ext/north-sinanju.js' ||
             f === 'public/app-ext/north-ryonpho.js' || f === 'public/app-ext/north-jungphyong.js') {
    assert.deepEqual(imps, ['./north-homes.js']);
    assert.equal(typeof (await import('../' + f)).default, 'function');
  } else if (f === 'public/app-ext/north-jangsusan.js') {
    assert.deepEqual(imps, ['./north-homes.js']);
    assert.equal(typeof (await import('../' + f)).default, 'function');
  } else if (f === 'public/app-ext/north-samjiyon.js') {
    assert.deepEqual(imps, ['./north-fronts.js', './north-homes.js']);
    assert.equal(typeof (await import('../' + f)).default, 'function');
  } else if (f === 'public/app-ext/north-fronts.js') {
    // The worker can decorate a mapped northern shop with the regional
    // building renderer and its lookup table. Both are public siblings.
    assert.deepEqual(imps, ['./north-homes.js', './north-shops.js']);
    for (const p of imps) assert.ok(fs.existsSync(new URL('../public/app-ext/' + p, import.meta.url)));
  } else if (f === 'public/app-ext/north-world.js' || f === 'public/app-ext/north-homes.js') {
    // Both the optional map and its road worker share the bridge grades.
    // Only the map reads the lakebed, on entry to a single tile.
    assert.deepEqual(imps, f.endsWith('north-world.js')
      ? ['./north-spans.js', './north-cart-book.js', './north-chongjin-lakebed.js'] : ['./north-spans.js']);
    for (const p of imps) assert.ok(fs.existsSync(new URL('../public/app-ext/' + p, import.meta.url)));
  } else if (f === 'public/app-ext/north-cart-book.js') {
    assert.deepEqual(imps, ['./north-cart-grids.js']);
  } else if (f === 'public/app-ext/north-cart-grids.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-cart-traces.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-cart-verge.js') {
    assert.deepEqual(imps, []);
  } else if (f === 'public/app-ext/north-places.js' || f === 'public/app-ext/north-songdowon-aquarium.js') {
    // The aquarium and Kaeson share moving ranges, with separate paint.
    assert.deepEqual(imps, ['./north-orbit.js']);
    assert.equal(typeof (await import('../public/app-ext/north-orbit.js')).orbitParts, 'function');
    assert.equal(typeof (await import('../' + f)).animateRides, 'function');
  } else if (/north-(tiers|waiting|anglers|forecourt|signals|park|fair|skaters)\.js$/.test(f)) {
    // Figures share one close, normal and far switch, and its quality check.
    const tiers = f.endsWith('-tiers.js'), skaters = f.endsWith('-skaters.js');
    assert.deepEqual(imps, tiers ? ['../lib/plain-view.js', '../lib/tier-set.js'] : skaters ? ['../lib/plain-view.js'] : f.endsWith('-fair.js') ? ['./north-tiers.js', '../lib/tier-set.js'] : ['./north-tiers.js']);
    assert.equal(typeof (await import('../public/app-ext/north-tiers.js')).figureTier, 'function');
  } else if (f === 'public/app-ext/north-plaza.js') {
    // Chongjin borrows the rider pool. Keep its paths local to the square.
    assert.deepEqual(imps, ['./north-cycles.js']);
    assert.equal(typeof (await import('../public/app-ext/north-cycles.js')).cyclists, 'function');
    assert.equal(typeof (await import('../public/app-ext/north-plaza.js')).plazaCyclists, 'function');
  } else if (f === 'public/app-ext/north-cycles.js') {
    // The optional cycle paths and plaza share the bicycle and seat a street citizen on it.
    assert.deepEqual(imps, ['./north-utility-bike.js', '../traffic-ext/bicycle.js', '../traffic-ext/cycle-rider.js', '../npc/citizen-double.js']);
    const bike = await import('../public/app-ext/north-utility-bike.js');
    assert.equal(typeof bike.roadster, 'function');
    assert.ok(Number.isFinite(bike.axle) && bike.axle > 0);
  } else if (f === 'public/app-ext/north-utility-bike.js') {
    assert.deepEqual(imps, ['../traffic-ext/bicycle.js', '../traffic-ext/bike-kit.js']);
  } else if (f === 'public/app-ext/north-chongchun-east.js' || f === 'public/app-ext/north-chongchun-courts.js') {
    // Both groups share the stonework, door and lamp masks. Only the
    // public sibling supplies them, even on a cold load.
    assert.deepEqual(imps, ['./north-sport-village.js']);
    const {paintHeritage: shared} = await import('../public/app-ext/north-sport-village.js');
    const {paintHeritage: paintSite} = await import(new URL('../' + f, import.meta.url));
    const trace = (paint, cell, lamps) => {
      const ops = [];
      const g = {
        createLinearGradient(...p) {
          ops.push(['gradient', ...p]);
          return {addColorStop(...v) { ops.push(['stop', ...v]); }};
        },
        fillRect(...p) { ops.push([typeof this.fillStyle === 'string' ? this.fillStyle : 'gradient', ...p]); },
        beginPath() {}, arc(...p) { ops.push(['arc', ...p]); }, fill() { ops.push(['fill', this.fillStyle]); },
        moveTo(...p) { ops.push(['from', ...p]); }, lineTo(...p) { ops.push(['to', ...p]); },
        stroke() { ops.push(['stroke', this.lineWidth, this.strokeStyle]); },
        save() {}, restore() {}, translate() {}, scale() {},
        fillText(text) { ops.push(['text', text]); }
      };
      assert.equal(paint(g, cell, lamps), true);
      if (!lamps) assert.ok(ops.length > 0);
      return ops;
    };
    for (const cell of [3, 4, 5, 6, 7]) for (const lamps of [false, true]) {
      assert.deepEqual(trace(paintSite, cell, lamps), trace(shared, cell, lamps));
    }
    assert.notDeepEqual(trace(paintSite, 1, false), trace(shared, 1, false));
    if (f.endsWith('-courts.js')) {
      const words = (cell, lamps) => trace(paintSite, cell, lamps)
        .filter(op => op[0] === 'text').map(op => op[1]).join('');
      for (const lamps of [false, true]) {
        assert.equal(words(8, lamps), '평양체육기자재공장');
        assert.equal(words(10, lamps), '평양체육기자재공장');
        assert.notDeepEqual(trace(paintSite, 1, lamps), trace(paintSite, 2, lamps));
      }
    }
  } else if (f.startsWith('public/app-ext/regional-transit/')) {
    const expected = {
      'planner.js': ['./transfer-walks.js', './planner-time.js', './planner-walk.js'],
      'transfer-walks.js': ['./planner-time.js'],
      'planner-time.js': ['./planner-walk.js'],
    };
    assert.deepEqual(imps, expected[f.split('/').at(-1)] || []);
    for (const spec of imps) assert.ok(fs.existsSync(new URL('../public/app-ext/regional-transit/' + spec, import.meta.url)));
  } else if (f === 'public/app-ext/nature-search.js') {
    assert.deepEqual(imps, ['./nature-query.js']);
    assert.ok(!rd(f).includes('import.meta.glob'));
  } else if (f.startsWith('public/app-ext/regional/')) {
    // The explorer is a closed lazy graph. No bundle imports or scene dependencies.
    const edges = {
      'abort.js': [],
      'guide.js': ['./lookup.js', './district/query.js', './indexing.js', './place.js', './district/guide.js', './access/guide.js', './ports.js'],
      'ports.js': ['./abort.js', './lookup.js', './indexing.js'],
      'lookup.js': ['./abort.js', './indexing.js'],
      'nearby-index.json': [],
      'walking-index.json': [],
      'park-index.json': [],
      'play-index.json': [],
      'play.js': ['./abort.js', './lookup.js', './place.js'],
      'nearby.js': ['./abort.js', './indexing.js', './lookup.js', './place.js'],
      'indexing.js': [],
      'place.js': [],
      'access/guide.js': ['../abort.js', './plan.js', './nearby.js', './view.js', './current.js', './editor.js', './local-guide.js', './ferry.js', '../../../harbours/ports.js', './train-guide.js', './link-guide.js', './coach.js', './bus.js', './rail.js'],
      'access/local-guide.js': ['../abort.js', './local-search.js', './link-pairs.js', './view.js', './plan.js', './local-rides.js', './local-change.js'],
      'access/local-change.js': ['../abort.js', './local-rides.js', './local-transfer.js', './view.js', './plan.js', './local-hubs.js'],
      'access/local-hubs.js': ['../abort.js', '../lookup.js', './plan.js', './local-search.js', './local-cells.js', './local-transfer.js'],
      'access/local-transfer.js': ['../abort.js', './local-search.js', '../lookup.js', './local-rides.js', './local-cells.js', './plan.js'],
      'access/local-search.js': ['../abort.js', '../lookup.js', './local-cells.js', './local-rides.js', './plan.js'],
      'access/local-rides.js': ['./local-cells.js', './plan.js'],
      'access/local-cells.js': ['./plan.js'],
      'bus-cells.json': [],
      'education.json': [],
      'education.js': ['./lookup.js', './indexing.js', './place.js'],
      'access/ferry.js': ['./view.js', './plan.js'],
      'access/bongyang-guide.js': [],
      'access/train-guide.js': ['../abort.js', './rail-pairs.js', './rail-data.js', './link-pairs.js', './view.js', './plan.js', './train-change.js'],
      'access/train-change.js': ['../abort.js', './rail-transfer.js', './rail-data.js', './rail-change.js', './plan.js', './view.js'],
      'access/rail-pairs.js': ['../abort.js', '../lookup.js', './rail-data.js', './link-pairs.js', './bongyang-guide.js', './plan.js'],
      'access/link-guide.js': ['../abort.js', './coach-data.js', './link-pairs.js', './view.js', './plan.js'],
      'access/link-pairs.js': ['./plan.js'],
      'access/current.js': ['../abort.js', '../lookup.js', '../indexing.js', './nearby.js', './plan.js', './view.js'],
      'access/editor.js': ['./plan.js', './trip.js', './view.js'],
      'access/trip.js': ['./plan.js'],
      'access/coach.js': ['../abort.js', './coach-data.js', './view.js', './plan.js'],
      'access/coach-data.js': ['../abort.js', '../lookup.js', './plan.js'],
      'access/bus.js': ['../abort.js', '../lookup.js', './plan.js', './view.js', './bus-page.js', './local-board.js'],
      'access/local-board.js': ['../abort.js', '../lookup.js', './local-cells.js', './bus-page.js'],
      'access/bus-page.js': ['./plan.js'],
      'access/rail.js': ['../abort.js', './rail-data.js', './plan.js', './view.js', './rail-transfer.js'],
      'access/rail-transfer.js': ['../abort.js', '../lookup.js', './rail-data.js', './rail-change.js', './plan.js', './view.js'],
      'access/rail-change.js': [],
      'access/rail-data.js': ['../abort.js', '../lookup.js', './plan.js'],
      'access/nearby.js': ['../abort.js', '../lookup.js', '../indexing.js', '../place.js', './plan.js'],
      'access/plan.js': [],
      'access/view.js': ['./plan.js', './nearby.js'],
      'district/scoped-units.js': ['../indexing.js'],
      'district/query.js': ['../abort.js', './scoped-units.js', '../indexing.js', '../lookup.js', '../place.js', './directory.js'],
      'district/directory.js': ['../abort.js', '../lookup.js', '../indexing.js'],
      'district/guide.js': ['../place.js', './directory.js', './park-bus-guide.js', './rural-guide.js', './village-guide.js'],
      'district/village-guide.js': ['../../../lib/kr-holidays.js', '../lookup.js', './village-index.js', './village-service.js', './rural-service.js', './village-view.js'],
      'district/village-index.js': [],
      'district/village-service.js': [],
      'district/village-view.js': ['./village-index.js', './rural-service.js'],
      'district/rural-guide.js': ['../abort.js', '../../../lib/kr-holidays.js', '../lookup.js', './rural-index.js', './rural-service.js', './rural-view.js', './ticket-guide.js'],
      'district/rural-index.js': [],
      'district/rural-service.js': [],
      'district/ticket-course.js': ['./rural-index.js', './rural-service.js'],
      'district/ticket-guide.js': ['./ticket-routes.js', './ticket-course.js', './ticket-progress.js', './ticket-player.js'],
      'district/ticket-player.js': [],
      'district/ticket-progress.js': ['./ticket-routes.js'],
      'district/ticket-routes.js': [],
      'district/rural-view.js': ['./rural-index.js', './rural-service.js'],
      'district/park-bus-guide.js': ['../abort.js', '../../../lib/kr-holidays.js', '../lookup.js', './park-bus-index.js', './park-bus-core.js'],
      'district/park-bus-index.js': [],
      'district/park-bus-core.js': [],
    };
    const file = f.slice('public/app-ext/regional/'.length);
    assert.deepEqual(imps, edges[file], f);
    // Load the selected directory only after its control is used.
    if (file === 'district/guide.js') {
      assert.deepEqual(imps.slice(staticCount), ['./park-bus-guide.js', './rural-guide.js', './village-guide.js'], f);
    } else if (file === 'district/rural-guide.js') {
      assert.deepEqual(imps.slice(staticCount), ['./ticket-guide.js'], f);
    } else if (/^district\/(rural|village|park-bus|ticket)-/.test(file)) {
      assert.equal(staticCount, imps.length, f);
    }
    for (const spec of imps) assert.ok(fs.existsSync(new URL(spec, new URL('../' + f, import.meta.url))));
  } else if (f === 'public/app-ext/search-civic.js') {
    // The on-demand adapter shares the existing coverage and tile cache.
    assert.deepEqual(imps, ['./search-civic-query.js', './regional/education.js', './regional/play.js', './regional/nearby.js', '../lib/civic-kr.js', '../lib/civic-kr-core.js']);
  } else if (f === 'public/app-ext/search-parking.js') {
    assert.deepEqual(imps, ['../traffic-ext/parking-lots-tile.js', './regional/lookup.js', './search-civic-query.js']);
  } else if (f === 'public/app-ext/search.js') {
    // Search may share the public airfield coordinates and nearby ranker. Load the explorer only on request.
    assert.deepEqual(imps, ['../airports/search.js', './search-civic-query.js', './search-near.js', './search-rows.js', '../mountains/search.js', './search-parking.js', './search-civic.js', './nature-search.js', './regional/guide.js']);
    const {airportRows}=await import('../public/airports/search.js');
    assert.equal(airportRows().filter(row=>row[0].includes('여객청사')).length,18);
  } else if (f === 'public/app-ext/north-masikryong.js') {
    // Keep the original glazing and hotel name when entering the new lobby.
    assert.deepEqual(imps, ['./north-monuments.js']);
    const coast = await import('../public/app-ext/north-monuments.js');
    const hotel = await import('../public/app-ext/north-masikryong.js');
    const facade = (module, lamps) => {
      const ops = [];
      const g = {
        beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
        fillRect(...p) { ops.push([this.fillStyle, ...p]); },
        fillText(...p) { ops.push([this.fillStyle, this.font, ...p]); }
      };
      assert.equal(module.paintHeritage(g, 13, lamps), true);
      assert.ok(ops.length);
      return ops;
    };
    for (const lamps of [false, true]) assert.deepEqual(facade(hotel, lamps), facade(coast, lamps));
  } else if (f === 'public/app-ext/north-masik-cable.js') {
    // The lift and ski runs share a clock. Only this local module may
    // supply the skiers and the markers along the pistes.
    assert.deepEqual(imps, ['./north-masik-course.js', './north-lift-path.js', '../props-ext/rail-kit.js']);
    const trails = await import('../public/app-ext/north-masik-course.js');
    assert.equal(typeof trails.createTrails, 'function');
    const cable = await import('../public/app-ext/north-masik-cable.js');
    const station = await import('../public/app-ext/north-masik-ski.js');
    assert.equal(typeof cable.createScenery, 'function');
    assert.equal(station.createScenery, cable.createScenery);
  } else if (f === 'public/app-ext/north-masik-ski.js' || f === 'public/app-ext/north-masik-course.js') {
    assert.deepEqual(imps, f.endsWith('-course.js') ? ['../lib/plain-view.js'] : []);
    const links = [...rd(f).matchAll(/^export .* from '([^']+)';$/gm)].map(m => m[1]);
    assert.deepEqual(links, f.endsWith('-ski.js') ? ['./north-masik-cable.js'] : []);
  } else if (f === 'public/app-ext/north-trolley.js') {
    // The road and rail vehicles share the route sampler and window paint.
    assert.deepEqual(imps, ['./north-transit.js']);
    assert.ok(fs.existsSync(new URL('../public/app-ext/' + imps[0], import.meta.url)));
  } else if (f === 'public/app-ext/korea-stream.js') {
    // The lane dependency clips surveyed access roads before they are streamed.
    const afterTunnels = imps.indexOf('../structs/korea-tunnels.js') + 1;
    assert.deepEqual(imps.splice(afterTunnels, 1), ['../structs/regional-lanes.js']);
    const lanes = await import('../public/structs/regional-lanes.js');
    assert.equal(typeof lanes.tileWays, 'function');
    assert.equal(typeof lanes.uncoveredWays, 'function');
    // Lakes with islands: the only user of the polygon cutter, which stays out of the bundle with it.
    // the painted village, the mapped ground of a campus, the beaches and the ground of Jeju: they import nothing but the kit of public/nature
    assert.deepEqual(imps, ['./catalogue-layers.js', './road-grades.js', './earcut.js', '../structs/hill-paint.js', './campus-ground.js', './beach-ground.js', './shore-edits.js', '../traffic-ext/base-rows.js', '../structs/deck-survey/page.js', './plaza-ground.js', '../structs/trackside/page.js', '../structs/roundabouts/index.js', '../structs/footways/page.js', './region-shops.js', '../structs/korea-tunnels.js', './chogang.js', '../nature/deokjin-pond.js', '../nature/uiam-lake.js', '../nature/jeju-ground.js', '../nature/halla-ground.js', '../nature/museom-ground.js', '../nature/sosu-ground.js', '../nature/maisan-ground.js', './crags.js', '../nature/ulsan-ground.js', '../mountains/ground.js', '../nature/mudeung-ground.js', '../coast/deungdaeseom.js', '../nature/museom-ground.js']);
    assert.equal(typeof (await import('../public/app-ext/earcut.js')).default, 'function');
  } else if (f === 'public/app-ext/crags.js' || f === 'public/app-ext/hyeongje-ground.js') {
    // Rock of the mountains: the one noise all of public/nature shares.
    assert.deepEqual(imps, ['../nature/kit.js']);
  } else if (f === 'public/app-ext/far-hills.js') {
    // Its mesh is worked out in the shared helper worker.
    assert.deepEqual(imps, ['../lib/aside.js']);
  } else if (f === 'public/app-ext/road-models.js') {
    // Road and pavement props: the modelling kit, the switch between their three versions and their weathering.
    assert.deepEqual(imps, ['./prop-shape.js', './prop-levels.js', './prop-wear.js', '../props-ext/lane-lamps.js', '../props-ext/site-lamps.js']);
  } else if (f === 'public/app-ext/prop-levels.js' || f === 'public/app-ext/zones.js') {
    // The campus and road props share visibility checks with street boxes.
    assert.deepEqual(imps, ['../props-ext/view-cull.js']);
  } else if (f === 'public/app-ext/small-cockpit.js') {
    // Cockpit fittings of the light plane and the helicopter: the interior modelling kit and the switch panels.
    assert.deepEqual(imps, ['./interior-kit.js', './cockpit-panels.js']);
  } else if (f === 'public/app-ext/block-watch.js') {
    // The street clock owns the lifetime of the Gangnam renderer.
    assert.deepEqual(imps, ['../lib/nearby.js', './ground-behind.js', './block-draw.js']);
    assert.match(rd(f), /import\('\.\/block-draw\.js'\)/);
  } else if (f === 'public/app-ext/block-draw.js') {
    assert.deepEqual(imps, ['./block-watch.js', './block-parts.js']);
  } else if (f === 'public/app-ext/car-draw.js') {
    // Reads a material's numbers the way the joined blocks do, and the planes of the view from the helper of the street boxes.
    assert.deepEqual(imps, ['./block-watch.js', '../props-ext/view-cull.js']);
  } else if (f === 'public/app-ext/vehicle-fx.js') {
    // Sounds and effects read the places and speeds of moving things from one module.
    assert.deepEqual(imps, ['./scene-movers.js']);
  } else if (f === 'public/app-ext/han-river.js') {
    // The bridges share a pure helper with the park to draw visible index ranges.
    assert.deepEqual(imps, ['../lib/view-runs.js', './mapo-bridge.js', './han-parts.js']);
    const ranges = rd('public/lib/view-runs.js');
    assert.match(ranges, /export function viewRuns\(/);
    assert.doesNotMatch(ranges, /\b(?:import|fetch)\s*[( {'"]/);
    const mapo = rd('public/app-ext/mapo-bridge.js');
    assert.match(mapo, /export function buildMapo\(/);
    assert.doesNotMatch(mapo, /\bimport\s*[( {'"]/);
  } else if (f === 'public/app-ext/fleet-damage.js') {
    // When and where a vehicle burns is here, how the smoke and fire look is its sibling.
    assert.deepEqual(imps, ['./damage-fx.js']);
  } else if (f === 'public/app-ext/fleet-light.js') {
    // The shown shape carries the turning wheels and the dents.
    assert.deepEqual(imps, ['./fleet-wheels.js', './car-dents.js']);
  } else if (f === 'public/app-ext/car-dents.js') {
    // Fallen two-wheelers and the pieces that drop off broken glass have files of their own.
    assert.deepEqual(imps, ['./fleet-wheels.js', './scooter-scars.js', './glass-bits.js']);
  } else if (f === 'public/app-ext/kerb-line.js') {
    // Fences stop at the same crossings that the walkers use.
    assert.deepEqual(imps, ['../npc/crosswalk.js']);
  } else if (f === 'public/app-ext/plaza-ground.js') {
    // The packs of the surveyed toll plazas and rest areas have one reader each, beside what draws them.
    assert.deepEqual(imps, ['../traffic-ext/toll-gates/load.js', '../traffic-ext/toll-gates/surface.js', '../traffic-ext/toll-gates/codec.js', '../props/rest-survey/store.js']);
  } else if (f === 'public/app-ext/prop-wear.js') {
    // Only the promise of the page's THREE.
    assert.deepEqual(imps, ['./prop-levels.js', './street-glow.js']);
  } else if (f === 'public/app-ext/lm-shadow.js') {
    // How one part is made ready, and where it lies on the card. Only this batch uses either.
    assert.deepEqual(imps, ['./lm-shadow-bake.js', './lm-shadow-rows.js']);
  } else if (f === 'public/app-ext/weather.js') {
    assert.deepEqual(imps, ['./snow-tracks.js']);
    assert.match(rd(f), /import\('\.\/snow-tracks\.js'\)/);
  } else if (f === 'public/app-ext/snow-tracks.js') {
    assert.deepEqual(imps, ['../winter/field.js']);
  } else if (f === 'public/app-ext/flight-feel.js') {
    // The AI assist view of the suit, fetched the first time somebody looks through its eyes.
    assert.deepEqual(imps, ['./suit-view.js']);
  } else assert.ok(imps.every(p => /^\.\/fleet-(wheels|aircraft|damage)\.js$/.test(p)), f + ' imports ' + imps);
  assert.ok(!/[\u00b7\u2013\u2014]/.test(rd(f)));
}

console.log('[PASS] app-ext modules: zones, weather and fleet (with aircraft, damage, wheels) live out of the bundle in public/app-ext; src files keep the same exports through the same make, lazy-entry APP_DEPS gives every name the modules take (streamer heightAt, not the createLazy one), nothing in src imports the moved files, public modules import only each other');
process.exit(0);
