// npm run dev, then node design-principle/changes/project-city-lens/projection.mjs http://localhost:5173/project/ [webkit|firefox|chrome]
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const [, , base, engine = 'chrome'] = process.argv;
if (!base?.endsWith('/')) throw Error('Pass the project URL ending in /');
const scenes = {namsan:103, gwanghwamun:0, gangnam:-16, yeouido:-99, jamsil:166};
const poses = [[0,0],[90,0],[180,0],[270,0],[0,90],[0,-90],[48,-6],[212,37],[308,-32]];
const rad = Math.PI / 180;

// Trace each screen sample back to one of the original six WebPs independently.
// The two pixels of overlap on every edge are outside the 90 degree field.
function sample(faces, x, y, z) {
  const axis = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  const [key, u, v] = Math.abs(x) === axis ? x > 0 ? ['r',-z,-y] : ['l',z,-y]
    : Math.abs(y) === axis ? y > 0 ? ['u',x,z] : ['d',x,-z]
      : z > 0 ? ['f',x,-y] : ['b',-x,-y];
  const col = Math.floor(768 + 766*u/axis), row = Math.floor(768 + 766*v/axis);
  const i = (row*1536 + col)*3;
  return faces[key].subarray(i,i+3);
}

const browser = await ({chrome:chromium, firefox, webkit})[engine].launch(engine === 'chrome' ? {channel:engine} : {});
try {
  const page = await browser.newPage({viewport:{width:390,height:844}, reducedMotion:'reduce', hasTouch:true, deviceScaleFactor:1});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const [file,front] of Object.entries(scenes)) {
    const faces = {};
    for (const side of 'frblud') {
      const src = new URL('../../../public/project/img/around/' + file + '-' + side + '.webp', import.meta.url);
      faces[side] = await sharp(fileURLToPath(src)).removeAlpha().raw().toBuffer();
    }
    let worst = 0;
    for (const [yaw,pitch] of poses) {
      const heading = (front+yaw+360)%360;
      const url = new URL(base);
      url.search = new URLSearchParams({view:file, mode:'360', lang:'ko', heading, tilt:pitch, zoom:140});
      await page.goto(String(url), {waitUntil:'domcontentloaded'});
      const viewer = page.locator('#viewer[open]:not([aria-busy]) #sphere');
      await viewer.waitFor({timeout:15000});
      assert.equal(parseInt(await page.locator('#bearing').innerText()), heading);
      const {width:w, height:h} = await viewer.boundingBox();
      const focal = Math.max(w*.53, h*.77)*1.4;
      const frame = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer();
      let sum = 0, count = 0;
      const s = Math.sin(yaw*rad), c = Math.cos(yaw*rad);
      const t = Math.sin(pitch*rad), u = Math.cos(pitch*rad);
      for (let row=90; row<h-90; row+=5) for (let col=7; col<w-7; col+=5) {
        const a = col+.5-w/2, b = h/2-row-.5;
        const forward = focal*u - b*t;
        const expected = sample(faces, a*c+forward*s, b*u+focal*t, forward*c-a*s);
        const offset = (row*w + col)*3;
        for (let k=0;k<3;++k) sum += Math.abs(expected[k] - frame[offset+k]);
        count += 3;
      }
      const mean = sum/count;
      assert(mean < 7, [engine, file, heading, pitch, mean].join(' '));
      worst = Math.max(worst, mean);
    }
    console.log(engine, file, poses.length, 'views, highest mean channel error', worst.toFixed(2), '/ 255');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
