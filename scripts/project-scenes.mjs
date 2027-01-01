// npm run dev, then node scripts/project-scenes.mjs around http://127.0.0.1:5173/ [output]
// Use cover or portrait for the Namsan opening view and light for noon and night.
// Review renders before placing them under public/project/img/.
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [pass, server, out = 'out/project/' + pass] = process.argv.slice(2);
if (!['light', 'around', 'cover', 'portrait'].includes(pass) || !server) throw Error('Expected around, light, cover or portrait, then a local game URL.');
const url = new URL(server);
if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw Error('Use a local development server.');
url.search = 'lang=ko&npc=0&season=summer';

// Place, latitude, longitude, bearing, metres above ground, pitch, vertical field of view, panorama light.
const portrait = pass === 'portrait';
const cover = portrait || pass === 'cover';
const cameras = cover ? [
  ['namsan', 37.5490199, 126.9984339, 272.48, 280.45, -6.4, 30.4, 'sunset']
] : [
  ['namsan', 37.55225, 126.9808, 103, 331, -4, 33, 'sunset'],
  ['gwanghwamun', 37.57508, 126.976815, 0, 13, -1.4, 32, 'noon'],
  ['gangnam', 37.4964, 127.02816, -16, 55, -6, 44, 'night'],
  ['yeouido', 37.52774, 126.93912, -99, 176, -3, 39, 'sunset'],
  ['jamsil', 37.51985, 127.10006, 166, 186, 6, 46, 'sunset']
];
const around = pass === 'around';
const viewport = portrait ? {width:1080, height:1728} : around ? {width:1536, height:1536} :
  {width:1920, height:cover ? 768 : 1080};
await mkdir(out, {recursive:true});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  channel: process.env.UI_BROWSER_CHANNEL,
  args: ['--disable-background-timer-throttling']
});
try {
  const page = await browser.newPage({viewport, locale:'ko-KR', deviceScaleFactor:1, timezoneId:'Asia/Seoul'});
  page.on('pageerror', err => console.warn(err.message));
  if (cover) await page.clock.setFixedTime(new Date('2026-07-21T19:33:00+09:00'));
  await page.goto(url.href, {waitUntil:'domcontentloaded', timeout:120000});
  await page.waitForFunction(() => window.__game && document.querySelector('#start')?.style.display === 'block',
    null, {timeout:150000});
  await page.evaluate(async () => {
    const g = window.__game;
    await g.ensureAll();
    g.env.setQuality('cinematic');
    g.tick(4, 1/60);
    g.renderer.setPixelRatio(1);
  });
  for (const [name, lat, lon, bearing, eye, pitch, fov, light] of cameras) {
    console.log('Loading', name);
    const pose = [lat, lon, bearing, eye, around ? 0 : pitch, around ? 78 : fov, 0];
    await page.evaluate(async pose => {
      const g = window.__game;
      g.env.syncTime('noon');
      g.tick(5, 1/60);
      const result = await g.shot(...pose);
      if (result.insideBuilding || result.movedOut) throw Error('Camera obstructed');
      const landmarks = await g.ensureLandmarks();
      await g.settleScene(55000);
      // Ready terrain can precede a landmark's geometry and textures.
      for (let i = 0; i < 24; i++) {
        landmarks.update(g.st.pos, g.camera);
        g.streamer.flushCommits(0);
        g.tick(1, 1/60);
        await new Promise(done => setTimeout(done, 120));
      }
      if (await g.settleScene(45000) < 2) throw Error('Scene did not settle');
      g.tick(8, 1/60);
    }, pose);
    for (const time of around || cover ? [light] : ['noon', 'night']) {
      const frames = await page.evaluate(async ({time, around, cover, portrait, bearing, width, height}) => {
        const g = window.__game, {renderer, scene, env} = g;
        if (cover) g.clockH = () => 19 + 33/60;
        env.syncTime(time);
        g.tick(5, 1/60);
        env.syncLandmarks();
        await new Promise(done => setTimeout(done, 440));
        g.tick(8, 1/60);
        if (env.tod !== time) throw Error('Time changed during capture');
        renderer.setSize(width, height, false);
        const cam = g.camera.clone();
        cam.aspect = width / height;
        if (around) {
          // Each edge extends two pixels beyond 90 degrees. Match the CSS cube radius.
          cam.fov = 2 * Math.atan(width / (width - 4)) * 180 / Math.PI;
          cam.zoom = 1;
          cam.clearViewOffset();
        }
        if (portrait) {
          // From the same camera, include the tower base above the text on short phones.
          cam.fov = 50;
          cam.rotation.set(-16 * Math.PI/180, -292 * Math.PI/180, 0, 'YXZ');
        }
        cam.updateProjectionMatrix();
        const shots = {};
        function save(key, quality) {
          const data = renderer.domElement.toDataURL('image/webp', quality);
          if (!data.startsWith('data:image/webp;base64,')) throw Error('WebP capture failed');
          shots[key] = data.split(',')[1];
        }
        if (cover) {
          const {THREE, streamer, weather} = g;
          const {createStreetAO} = await import(new URL('app-ext/street-ao.js', document.baseURI).href);
          const {tracePass, cityLight, loadPbr} = await import(new URL('src/streamer.js', document.baseURI).href);
          let sunPosition;
          scene.traverse(object => { if (object.isSky) sunPosition = object.material.uniforms.sunPosition; });
          if (!sunPosition) throw Error('Game sky unavailable');
          env.setOvercast(0, true, 0, false, 0);
          const picture = createStreetAO(THREE, renderer, cam, tracePass, {
            scene, env, cityLight, loadPbr, sunPosition, weather, facadeTiles:streamer.facadeTiles, lake:streamer.lakeUniforms
          });
          try {
            // Converge the temporal resolve and the eye adaptation on the fixed scene.
            for (let i=0; i<24; ++i) {
              cam.updateMatrixWorld(true);
              if (!picture.render(() => renderer.render(scene, cam), true)) throw Error('Cinematic resolve failed');
              if (i < 23 && i % 4 === 3) await new Promise(requestAnimationFrame);
            }
            save(time, portrait ? .835 : .87);
          } finally {
            picture.dispose();
          }
          return shots;
        }
        const sides = [['f',0,0], ['r',90,0], ['b',180,0], ['l',-90,0], ['u',0,90], ['d',0,-90]];
        for (const [side, yaw, tilt] of around ? sides : [[time]]) {
          if (around) cam.rotation.set(tilt * Math.PI/180, -(bearing + yaw) * Math.PI/180, 0, 'YXZ');
          cam.updateMatrixWorld(true);
          renderer.render(scene, cam);
          save(side, around ? .862 : .849);
        }
        return shots;
      }, {time, around, cover, portrait, bearing, ...viewport});
      for (const [side, frame] of Object.entries(frames)) {
        const file = cover ? 'seoul-' + name + (portrait ? '-portrait' : '') + '.webp' : name + '-' + side + '.webp';
        await writeFile(join(out, file), Buffer.from(frame, 'base64'));
        console.log(file, time);
      }
    }
  }
} finally {
  await browser.close();
}
