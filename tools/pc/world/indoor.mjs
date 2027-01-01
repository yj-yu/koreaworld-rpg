// Only for a disposable automated playthrough on a fresh local origin.
// A test home and a shop at the test position do not assert an address,
// owner or actual business. Existing game code supplies the rooms and rules.
export async function indoorVisit() {
  const g = window.__game;
  const inspect = async id => {
    g.zeroHitch.renderFrame();
    await window.__koopCheckRoom(id);
  };
  const { x,z } = g.st.pos;
  const key = 'seoulworld-rpg.phone.v1';
  const phone = JSON.parse(localStorage.getItem(key) || '{}');
  phone.home = { x,z, name:'검증용 집' };
  localStorage.setItem(key,JSON.stringify(phone));
  const { createLife } = await import('/life/life.js');
  const life = await createLife({ G:g });
  life.act('possess',{ need:{ hun:25 } });
  const before = life.state.n.hun;
  life.act('eat',{ k:'test-meal' });
  const { hydrateLifeState } = await import('/life/life.js');
  const body = JSON.parse(localStorage.getItem('seoulworld-rpg.life.v1'));
  const after = hydrateLifeState(structuredClone(life.state),body,Object.keys(life.state.n)).n.hun;
  if (!await life.enterHome() || !g.home?.active) throw Error('home did not open');
  let home;
  try {
    g.tick(3);
    const room = g.home.room;
    let meshes = 0;
    room.built.group.traverse(o => { if (o.isMesh) ++meshes; });
    const lights = room.lightsOn;
    await inspect('Home');
    g.home.act('lights');
    const toggled = room.lightsOn !== lights;
    await inspect('Lights');
    g.home.act('lights');
    home = { meshes,toggled,restored:room.lightsOn === lights,spots:room.built.spots.length };
  } finally {
    g.home.exit(true,true);
  }
  g.tick(2);
  const shop = { name:'검증용 편의점',kind:'shop',sk:'conv',x:g.st.pos.x,z:g.st.pos.z };
  try {
    await g.interact.run(shop);
    if (!g.interact.inside) throw Error('shop did not open');
    g.tick(3);
    if (g.interact.room()?.sk !== shop.sk) throw Error('wrong room');
    await inspect('Shop');
  } finally {
    g.interact.exitRoom();
  }
  g.tick(2);
  return { before,after,home,shop:shop.sk,outside:!g.home.active && !g.interact.inside,
    finite:[g.st.pos.x,g.st.pos.y,g.st.pos.z].every(Number.isFinite) };
}
