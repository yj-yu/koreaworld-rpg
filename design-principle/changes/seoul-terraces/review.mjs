// npm run ui:visual. The views use the same in-game camera at both revisions.
// Origin in degrees, then offsets in city metres. A pose gives the name, east,
// south, heading clockwise from north, eye height, pitch, PC and phone vertical
// field of view, time, then whether height is relative to the landmark anchor.
const sites = [
  {
    id: 'namsan-tower', center: [37.5512, 126.9882], start: [37.5517865, 126.9884912, 193],
    poses: [
      ['east', 48.3, -3.25, 260, 1.65, 14, 65, 83, 'noon'],
      ['stair', -23.5, -45.5, 164, 1.65, 9, 54, 74, 'noon'],
      ['gate', 44.5, -2.27, 260, 1.65, 7, 52, 78, 'night'],
    ],
  },
  {
    id: 'samsung-seocho', center: [37.496559, 127.02637], start: [37.4988378, 127.0274934, 157],
    poses: [
      ['garden', 10.3735, -82.1121, 150.0476, 58, -34, 46, 62, 'noon', true],
      ['tree', 28.4183, -60.1033, 183.3148, 26.55, -4, 56, 71, 'noon', true],
      ['terrace', 22.3971, -55.6614, 158.6058, 23.56, 2, 63, 78, 'night', true],
    ],
  },
];

async function settle(page, url, site) {
  const [lat, lon] = site.start;
  const u = new URL(url);
  u.search = new URLSearchParams({ lang:'ko', lat, lon, npc:'0', season:'summer' });
  await page.goto(u.href, {waitUntil:'domcontentloaded', timeout:120000});
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block',
    null, {timeout:170000});
  return page.evaluate(async ({id,center,start}) => {
    const g = window.__game;
    await g.ensureAll();
    g.env.setQuality('cinematic');
    g.env.syncTime('noon');
    g.tick(4,1/60);
    g.renderer.setPixelRatio(1);
    const first = await g.shot(...start,1.65,4,60,0);
    if (first.insideBuilding || first.movedOut) throw Error('Start occupied at '+id);
    const lm = await g.ensureLandmarks();
    const o = g.manifest.origin;
    const x = (center[1]-o.lon)*o.kx, z = (o.lat-center[0])*o.kz;
    await g.settleScene(50000);
    for (let i=0; i<24; i++) {
      lm.update(g.st.pos,g.camera);
      g.streamer.flushCommits(0);
      g.tick(1,1/60);
      await new Promise(done => setTimeout(done,110));
    }
    if (await g.settleScene(45000)<2) throw Error('Streaming at '+id);
    g.tick(8,1/60);
    let visible = false;
    g.scene.traverseVisible(obj => {
      if (obj.name === 'lm-near-'+id) visible = true;
    });
    if (!visible) throw Error('Missing near model at '+id);
    return {x,z,base:g.heightAt(x,z)};
  },site);
}

async function photo(page, pose, anchor) {
  await page.evaluate(async ({pose,anchor,size}) => {
    const [,east,south,heading,eye,pitch,pc,phone,time,fixed] = pose;
    const g = window.__game, {renderer,scene} = g;
    if (g.env.tod !== time) {
      g.env.syncTime(time);
      g.tick(5,1/60);
      g.env.syncLandmarks();
      await new Promise(done => setTimeout(done,520));
      g.tick(12,1/60);
    }
    if (g.env.tod !== time) throw Error('Unexpected clock');
    const {width,height} = size;
    const x = anchor.x+east, z = anchor.z+south;
    const camera = g.camera.clone(), rad = Math.PI/180;
    renderer.setSize(width,height,false);
    camera.aspect = width/height;
    camera.zoom = 1;
    camera.clearViewOffset();
    camera.position.set(x,eye+(fixed ? anchor.base : g.heightAt(x,z)),z);
    camera.fov = width>height ? pc : phone;
    camera.rotation.set(pitch*rad,-heading*rad,0,'YXZ');
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    renderer.render(scene,camera);
    // Retain the exact frame without the HUD while the WebGL buffer is cleared.
    const frame = document.getElementById('terrace-photo') || document.createElement('img');
    frame.id = 'terrace-photo';
    frame.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647';
    frame.src = renderer.domElement.toDataURL('image/png');
    document.body.append(frame);
    await frame.decode();
    if (frame.naturalWidth!==width || frame.naturalHeight!==height) throw Error('Unexpected render size');
  },{pose,anchor,size:page.viewportSize()});
}

export async function run({page,url,capture}) {
  await page.clock.setFixedTime(new Date('2026-07-21T12:30:00+09:00'));
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  for (const site of sites) {
    const anchor = await settle(page,url,site);
    for (const pose of site.poses) {
      await photo(page,pose,anchor);
      await capture(pose[0],'#terrace-photo');
    }
  }
  if (errors.length) throw Error(errors.join(' / '));
}
