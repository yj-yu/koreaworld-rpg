// Capture the actual nearby action immediately after a successful kick, before another scene tick.
export async function run({ page, device, side, url, capture }) {
  const mobile = device === 'mobile', action = page.locator('#use-action');
  const use = () => mobile ? action.tap() : page.keyboard.press('KeyF');
  const target = new URL(url);
  target.search = new URLSearchParams({ lang:'ko', server:'off', touch: mobile ? '1' : '0', lowspec:'1', lat:'37.5593', lon:'126.9943' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ contentType:'text/css', body:'' }));
  page.setDefaultTimeout(180000);
  // Set the kick timing at the instant input arrives, even on a software renderer.
  await page.addInitScript(() => {
    const align = () => {
      const r = window.__game?.visit?.get('namsangol')?.rules?.round;
      if (r) r.t = performance.now() - r.P * 960;
    };
    for (const event of ['keydown','click']) window.addEventListener(event, align, true);
  });
  await page.goto(target.href, { waitUntil:'domcontentloaded' });
  await page.waitForFunction(() => window.__game && getComputedStyle(document.getElementById('start')).display !== 'none');
  await page.evaluate(() => {
    // Compare the DOM alone. Keep the camera transform, skip drawing the 3D world on software renderers.
    __game.renderer.setPixelRatio(.2);
    __game.renderer.render = (_, camera) => camera.updateMatrixWorld();
  });
  console.log('Starting the game');
  await page.locator('#start').click();
  await page.waitForFunction(() => __game.worldFrames > 1 && getComputedStyle(document.getElementById('loading')).display === 'none', null, { timeout:360000 });
  await page.evaluate(async () => {
    const g = __game;
    document.querySelector('#koop-me .x, #koop-me button.n')?.click();
    document.querySelector('#uc-skip')?.click();
    if (g.st.mode !== 'walk') g.setMode('walk');
    g.ensureRooftops?.();
    await g.ensureInteract();
  });
  console.log('Loading the yard');
  await page.waitForFunction(() => !!__game.visit?.get('namsangol')?.mesh, null, { timeout:240000 });
  await page.evaluate(() => {
    const g = __game, {kit} = g.visit.live.get('namsangol');
    kit.hour = () => 12;
    kit.kst = () => new Date('2026-03-03T12:00:00Z');
    const x = 1445.25, z = 796.45;
    g.st.pos.set(x,kit.ground(x,z),z);
    g.velVec.set(0,0,0);
    g.st.vy = 0;
    g.st.onGround = true;
    g.keys.clear();
  });
  console.log('Getting the pickup prompt');
  await page.waitForFunction(() => __game.interact?.current?.label?.includes('제기차기') && document.querySelector('#use-action')?.title.includes('제기차기'));
  await use();
  console.log('Picking up the jegi');
  await page.waitForFunction(() => {
    if (__game.visit.get('namsangol').state.game?.k !== 'jegi' || !document.querySelector('#use-action')?.title.includes('제기 차기')) return false;
    window.__loopHook = () => {};
    return true;
  });
  await page.evaluate(() => {
    const yard = __game.visit.get('namsangol');
    for (let i=0; i<24 && !yard.rules.round; i++) yard.step(.05);
    if (!yard.rules.round) throw Error('No live round');
  });
  await use();
  const result = await page.evaluate(() => {
    const b = document.getElementById('use-action'), box = b.getBoundingClientRect();
    return {
      kicks: __game.visit.get('namsangol').rules.round?.n,
      kick: !!__game.interact.current?.label.includes('제기 차기') && b.title.includes('제기 차기'),
      hit: b.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)),
    };
  });
  console.log(device, side, result);
  const after = side === 'after';
  if (result.kicks !== 1 || result.kick !== after || result.hit !== after || errors.length)
    throw Error(JSON.stringify({ result, errors }));
  await capture('first-kick','#explore-use',{ allowMissing: !after });

  if (!after) return;

  // Do not run the nearby scan between inputs. Every kick must reach the same round.
  const before = await page.evaluate(() => __game.life.state.n.fun);
  for (let n = 2; n <= 10; n++) {
    await use();
    const count = await page.evaluate(() => __game.visit.get('namsangol').rules.round?.n);
    if (count !== n) throw Error('Expected kick ' + n + ', got ' + count);
  }
  const end = await page.evaluate(() => {
    const yard = __game.visit.get('namsangol');
    yard.rules.round.t = performance.now() - 2000;
    yard.step(.05);
    yard.step(.05);
    return {
      record: yard.state.kept.jegi,
      fun: __game.life.state.n.fun,
      saved: JSON.parse(localStorage.getItem('seoulworld-rpg.life.v1') || '{}').n?.fun,
    };
  });
  console.log(device, { before, ...end });
  if (end.record !== 10 || end.fun !== Math.min(100, before + 15) || end.saved !== end.fun || errors.length)
    throw Error(JSON.stringify({ before, end, errors }));
}
