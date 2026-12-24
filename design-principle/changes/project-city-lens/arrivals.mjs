// Keep the world point, season and available input identical on both revisions.
// A previous game may ignore the viewing direction in the link.
import assert from 'node:assert/strict';
export const views = { pc:[1280,720,false], mobile:[390,844,true] };
const places = {
  namsan: [37.5517865, 126.9884912, 193, '서울, 남산'],
  gwanghwamun: [37.5754182, 126.9768116, 358, '서울, 광화문'],
  gangnam: [37.4988378, 127.0274934, 157, '서울, 강남역'],
  yeouido: [37.5290759, 126.9314755, 155, '서울, 여의도'],
  jamsil: [37.5231811, 127.0999102, 163, '서울, 잠실'],
};

export async function run({page, url, side, capture}) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const [place, [lat,lon,bearing,label]] of Object.entries(places)) {
    if (side === 'after') {
      const project = new URL('project/', url);
      project.search = new URLSearchParams({lang:'ko',view:place});
      await page.goto(project.href, {waitUntil:'domcontentloaded', timeout:60000});
      const link = new URL(await page.locator('#visit').evaluate(a => a.href));
      assert.equal(link.pathname, new URL(url).pathname);
      assert.deepEqual(Object.fromEntries(link.searchParams), {
        lang:'ko',lat:String(lat),lon:String(lon),bearing:String(bearing),label
      });
    }
    const target = new URL(url);
    target.search = new URLSearchParams({lang:'ko', lat, lon, bearing, label, season:'summer', npc:0});
    await page.goto(target.href, {waitUntil:'domcontentloaded', timeout:120000});
    await page.waitForFunction(() => window.__game && document.querySelector('#start')?.style.display === 'block',
      null, {timeout:150000});
    const pick = await page.evaluate(() => window.__spawnPick);
    assert.deepEqual([pick.lat, pick.lon, pick.label], [lat,lon,label]);
    await page.locator('#start').click({timeout:60000});
    await page.waitForFunction(() => window.__game.worldFrames > 16, null, {timeout:120000});
    const view = await page.evaluate(async ([lat,lon]) => {
      const g = window.__game, origin = g.manifest.origin;
      const clean = await g.settleScene(60000);
      const {x,y,z} = g.st.pos;
      const east = (lon-origin.lon)*origin.kx, south = (origin.lat-lat)*origin.kz;
      g.env.syncTime('noon');
      g.renderer.domElement.dataset.arrival = 'true';
      return {clean,offset:Math.hypot(east-x,south-z),height:y-g.surfaceAt(x,z),water:g.coverAt(x,z)===3,
        mode:g.st.mode,bearing:(Math.round(-g.st.camYaw*180/Math.PI)%360+360)%360};
    }, [lat,lon]);
    console.log(place, side, JSON.stringify(view));
    assert(view.clean && view.offset < 2 && Math.abs(view.height)<1 && !view.water && view.mode==='walk');
    if (side === 'after') assert.equal(view.bearing, bearing);
    await page.evaluate(() => document.fonts.ready);
    await capture('enter-' + place, 'canvas[data-arrival]');
    if (side === 'after') {
      const distance = await page.evaluate(() => {
        const g = window.__game, p = g.st.pos;
        const x = p.x, z = p.z;
        g.keys.add('KeyW');
        try { g.tick(90, 1/60); } finally { g.keys.delete('KeyW'); }
        return Math.hypot(p.x-x, p.z-z);
      });
      assert(distance > 1.8, 'First steps blocked at ' + place + ', ' + distance + ' m');
    }
  }
  assert.deepEqual(errors, []);
}
