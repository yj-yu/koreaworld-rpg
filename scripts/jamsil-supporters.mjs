// With the Vite dev server running, node scripts/jamsil-supporters.mjs http://localhost:5173
// Render our own seated citizens once for the distant seats across the pitch.
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';

const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage();
  page.on('pageerror',console.error);
  await page.route('**/supporters.html', r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
  await page.goto(new URL('supporters.html', process.argv[2]).href);
  const uri = await page.evaluate(async()=>{
    const THREE = await import('/node_modules/three/build/three.module.js');
    const {archAvatar} = await import('/avatar/look.js');
    const {getStage} = await import('/people/stage.js');
    const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-.54,.54,.84,-.84,.1,9);
    const renderer = new THREE.WebGLRenderer({alpha:true,antialias:true});
    renderer.setSize(192,384);
    camera.position.set(0,.81,4);
    const key = new THREE.DirectionalLight(0xfff7e5,2.05);
    key.position.set(1,2,3);
    scene.add(key,new THREE.HemisphereLight(0xfffaff,0xffdec9,2.1));
    window.__game = {THREE,renderer,camera,scene};
    const stage = await getStage(), canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    for (let i=0;i<32;i++) {
      const id = 'jamsil-seat-'+i, age = 19+(i*23)%43, sex = i%3 ? 'f' : 'm';
      const profile = archAvatar({uuid:id,age},'kr-youth-'+sex);
      const shirt = ['#df1624','#a31b37','#fa3440','#c93830','#1355b4','#19438b','#276edd','#699aea',
        '#f6f0e4','#ece6df','#c5bdaa','#fafaf8','#364361','#222737','#3e4542','#d8aa61'][i%16];
      const wear = [(i%5===1?'hoodie':i%5===2?'sweater':'tee')+' '+shirt,'jeans #34384b'];
      const fan = await stage.solo(profile,{id,age,gear:{outfit:{wear,shoes:'sneakers #eeeeee'}}});
      fan.obj.rotation.y = ((i*7)%11-5)*.07;
      scene.add(fan.obj);
      const sit = {sit:1,st:{seatHeight:.435,back:true}};
      if (i%4===2) fan.acts.start('clap');
      if (i%7===0) fan.acts.start('high_hand');
      for (let j=0;j<12;j++) fan.step(.08,0,null,sit);
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,i%8*64,Math.floor(i/8)*128,64,128);
      fan.dispose();
    }
    stage.close();
    return canvas.toDataURL('image/webp',.96);
  });
  await writeFile('public/sites/jamsil-football/supporters.webp',Buffer.from(uri.split(',')[1],'base64'));
} finally {
  await browser.close();
}
