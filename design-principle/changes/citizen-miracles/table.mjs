// Meal visibility, isolated from the player's pose, clock, weather and camera input.
// Serve each checkout root over localhost, as for citizen-miracles.mjs.
export const views = { pc:[1280,720,false], mobile:[390,844,true] };

export async function run({ page, url, capture }) {
  const base = new URL('/public/', url).href;
  await page.route(base, r => r.fulfill({ contentType:'text/html', body:`<!doctype html>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>body{margin:0}canvas{display:block}</style><canvas></canvas>` }));
  for (const file of ['three.module.js','three.core.js']) {
    await page.route(base + file, r => r.fulfill({ path:'node_modules/three/build/' + file, contentType:'text/javascript' }));
  }
  await page.goto(base);
  await page.evaluate(async () => {
    let seed = 42;
    Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const T = await import('./three.module.js');
    const { homeGeometry } = await import('./home/home.js');
    const { items } = await (await fetch('./data/life-ui.json')).json();
    const mat = new T.MeshStandardMaterial({ vertexColors:true, roughness:.68 });
    const { build, cylG } = homeGeometry(T, Object.fromEntries(items.map(row => [row[0],row])), () => mat);
    const built = build({ type:'studio', items:[] }), t = built.table;
    const scene = new T.Scene();
    scene.add(built.group, new T.HemisphereLight(0xfff6eb,0xa8c3e2,1.76));
    const sun = new T.DirectionalLight(0xffe5cd,2.27);
    sun.position.set(-2,5,2);
    scene.add(sun);

    // Execute the actual serving code on each side with both seats reserved.
    const src = await (await fetch('./home/home.js')).text();
    const start = src.indexOf('let mealMesh ='), end = src.indexOf('// walking.js', start);
    if (start < 0 || end < start) throw Error('Missing meal setup');
    const at = built.spots.find(s => s.id === 'chair1');
    const room = { built, scene, O:new T.Vector3(), steam:{}, fam:[{seat:at,mode:'sit'}] };
    const serve = new Function('THREE','cur','mat','cylG','toTable',src.slice(start,end) + ';return serveMeal');
    const cook = serve(T,room,() => mat,cylG,() => {});
    cook(cook.length ? await import('./home/meal.js') : undefined);

    const aspect = innerWidth / innerHeight;
    const camera = new T.PerspectiveCamera(45, aspect, .025, 40);
    camera.zoom = Math.min(1, aspect / 1.32);
    camera.position.set(t.x + .41, t.h + .55, t.z - .67);
    camera.lookAt(t.x, t.h + .015, t.z);
    camera.updateProjectionMatrix();
    const renderer = new T.WebGLRenderer({ canvas:document.querySelector('canvas'), antialias:true, preserveDrawingBuffer:true });
    renderer.setSize(innerWidth,innerHeight);
    renderer.setClearColor(0x142031);
    renderer.render(scene,camera);
  });
  await capture('table', 'canvas');
}
