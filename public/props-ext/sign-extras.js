// 번들 밖 글자 소품(public/props-ext, vite 번들 예산 밖): 옥상 광고판 글자, 아파트 동 번호
// rooftop-props.js가 처음 쓸 때 한 번 받아 옵니다. THREE, 공용 글리프 아틀라스, line, legendMesh는 번들에서 넘겨받습니다.
import { followNearby } from '../lib/nearby.js';
import { inSeoul } from './road-furniture-core.js';
import { streetWalls } from './street-areas.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

// 옥상 광고판(seoul-rooftop-sign, rooftop-props 슬롯 19, 위치 자체가 절차적 추정) 판면 글자: 그 건물 주변 25m 안 실제 상가 간판 상호 하나(입주 상호라는 근거 없음, 추정)
//   상호가 없는 판은 빈 광고판에 흔한 안내 문구, 노을 그림판은 그림만. 판면(glb): 로컬 z = 0.49, x ±4.58, y 1.79~5.55.
//   bs: [{ x, y, z, yaw, s }], names: [[x, z, , name], ...] (간판 메시 userData.signInfo)
// 도안 번호: app-ext/rooftops.js BOARD 셰이더의 vStair.z와 같은 식(float32 자리). 도안마다 글자 자리 [가운데 x, 반폭, 아래 y, 높이]
export const boardLayout = (x, z) => ((Math.floor(Math.fround(x)) + 3 * Math.floor(Math.fround(z))) % 24 + 24) % 4;
export const BOARD_TEXT = [[0, 3.95, 3.15, 1.65], [1.42, 2.85, 2.95, 1.6], [-.35, 3.75, 2.95, 1.6], [0, 3.9, 3.55, 1.35]];
const VACANT = ['광고 문의', '광고 문의', '임대 문의', ''];
export function createRoofBillboards({ atlas, line, legendMesh }, host) {
  let mesh = null, kx = new Int32Array(0), kn = -1, kl = -1;
  const uv = [0, 0, 0, 0];
  return {
    update(bs, names) {
      // Same answer as comparing the joined "x,z" list plus names.length, without building strings on every rooftop rebuild
      const H = host(), n = bs.length;
      let same = n === kl && names.length === kn;
      for (let i = 0; same && i < n; i++) same = kx[2 * i] === (bs[i].x | 0) && kx[2 * i + 1] === (bs[i].z | 0);
      if (same) return;
      if (kx.length < 2 * n) kx = new Int32Array(2 * n + 64);
      for (let i = 0; i < n; i++) { kx[2 * i] = bs[i].x | 0; kx[2 * i + 1] = bs[i].z | 0; }
      kl = n; kn = names.length;
      mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null;
      if (!bs.length || !names.length || !H) return;
      const P = [], U = [], I = [], used = new Set();
      for (const b of bs) {
        let best = null, bd = 625;
        for (const n of names) { const d = (n[0] - b.x) ** 2 + (n[1] - b.z) ** 2, L = n[3].length; if (d < bd && L >= 2 && L <= 9 && !used.has(n[3])) { bd = d; best = n[3]; } }
        const lay = boardLayout(b.x, b.z), [ox, hw, y, h] = BOARD_TEXT[lay], text = best || VACANT[lay], k = best ? 1 : .72;
        if (best) used.add(best);
        if (!text) continue;
        const s = Math.sin(b.yaw), c = Math.cos(b.yaw);
        line(atlas, uv, P, U, I, text, b.x + (s * .53 + c * ox) * b.s, b.z + (c * .53 - s * ox) * b.s, s, c, hw * k * b.s, b.y + (y + h * (1 - k) / 2) * b.s, h * k * b.s);
      }
      if (P.length) H.add(mesh = legendMesh(atlas, P, U, I, 'roof-billboard-legends', [.94, .93, .9], 1.25));
    },
    dispose() { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; },
  };
}

// 아파트 동 번호(public/data/apt-dong-numbers.json, scripts/build-apt-dong-numbers.mjs, OSM 건물 이름 'N동'): 짧은 쪽 두 벽 위쪽에 크게(글자 크기,색은 추정)
//   rebuild 때 플레이어 450 m 안 건물만, 메시 1개(공용 글리프 아틀라스)
export function createAptNumbers({ atlas, line, legendMesh }, scene, heightAt) {
  let D = [], mesh = null, key = '', raf = 0;
  const uv = [0, 0, 0, 0];
  // 배포본은 2km 타일(data/apt/a_*.json, scripts/pack-chunks-v2.mjs)로 나뉘어 근처 타일만 받는다. 타일이 오면 마지막 자리로 다시 만든다
  let idx = null, got = new Set(), lx = NaN, lz = NaN, api;
  const url = f => new URL('data/' + f, document.baseURI);
  fetch(new URL('data/apt-dong-numbers.json', document.baseURI)).then(r => r.json()).then(a => { if (Array.isArray(a)) D = a; else idx = a; if (lx === lx) api.update(lx, lz); }, () => {});
  return api = {
    update(px, pz) {
      lx = px; lz = pz;
      if (idx) for (let tx = Math.floor((px - 460) / idx.tile); tx <= Math.floor((px + 460) / idx.tile); tx++) for (let tz = Math.floor((pz - 460) / idx.tile); tz <= Math.floor((pz + 460) / idx.tile); tz++) {
        const k = tx + '_' + tz;
        if (got.has(k) || !idx.k.includes(k)) continue;
        got.add(k); fetch(url('apt/a_' + k + '.json')).then(r => r.json()).then(a => { D = D.concat(a); api.update(lx, lz); }, () => got.delete(k));
      }
      const near = D.filter(d => (d[0] - px) ** 2 + (d[1] - pz) ** 2 < 2e5), k = near.length + ',' + (near[0]?.[0] | 0);
      if (k == key) return;
      key = k;
      // 글자 만들기는 프레임마다 4 ms씩(rAF), 다 되면 옛 메시와 바꾼다(한 프레임에 몰면 10 ms 넘게 걸렸다)
      const g = build(near); dropTurn(raf);
      const run = () => { const t0 = performance.now(); let r; do r = g.next(); while (!r.done && performance.now() - t0 < 4); raf = r.done ? 0 : nextTurn(run); };
      if (typeof requestAnimationFrame === 'function') run(); else for (const _ of g);
    },
    dispose() { dropTurn(raf); mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; D = []; },
  };
  function* build(near) {
    const P = [], U = [], I = [];
    let n = 0;
    for (const [cx, cz, ux, uz, a, b, h, t] of near) {
      if (!(++n & 15)) yield;
      const th = Math.min(6, Math.max(3, b * .5)), y = heightAt(cx, cz) + h - th - 2.2;
      for (const e of [1, -1]) line(atlas, uv, P, U, I, t, cx + ux * e * (a + .12), cz + uz * e * (a + .12), ux * e, uz * e, b * .8, y, th);
    }
    yield;
    mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null;
    if (P.length) scene.add(mesh = legendMesh(atlas, P, U, I, 'apt-dong-numbers', [.16, .2, .32], 0));
  }
}

// 한강 도로교 교명판. 교량 이름, 상판과 난간은 한강 자료를 같이 쓴다.
// 돌의 모양과 크기, 난간에서의 위치는 추정치다. 철교에는 놓지 않는다.
// The cap is 3.4 m long. Seat the stone on the outer parapet and
// follow its actual direction, including the bent and flared decks.
// At a slip road use the first uninterrupted stretch of parapet.
export function bridgeStone(geo, b, sg, dir) {
  const d = b.decks[0], gaps = d.exits?.[+(sg > 0)] || [];
  const edge = s => geo.offsetAt(b.curve, s) + sg * (d.mapo ?
    geo.mapoEdge(s, sg, true) - .15 : geo.slabHalf(d, s, sg) - .25);
  for (let s = dir > 0 ? d.sA + 3 : d.sB - 3; s > d.sA + 2 && s < d.sB - 2; s += dir * 2) {
    let clear = true;
    for (let k = 0; k < gaps.length; k += 2) if (s + 2 >= gaps[k] && s - 2 <= gaps[k + 1]) clear = false;
    if (!clear) continue;
    const a = edge(s - 1.6), c = edge(s + 1.6), l = (a + c) * .5;
    if (Math.abs(edge(s) - l) > .08) continue;
    const turn = (c - a) / 3.2, tx = b.ux - b.uz * turn, tz = b.uz + b.ux * turn, norm = Math.hypot(tx, tz);
    return { s, x: b.x1 + b.ux * s - b.uz * l, z: b.z1 + b.uz * s + b.ux * l,
      y: geo.deckYAt(d, s, l - geo.offsetAt(b.curve, s)),
      ux: tx / norm, uz: tz / norm };
  }
}

export function createBridgeNames({ atlas, line, legendMesh, THREE, hanDecks }, scene) {
  let meshes = [], ticket = 0;
  const uv = [0, 0, 0, 0];
  function* build() {
    const geo = hanDecks();
    const P = [], U = [], I = [], SP = [], SI = [];
    const box = (cx, y0, cz, ux, uz, hl, hw, h) => { // 길이 축 (ux, uz), 옆 축 (-uz, ux)
      const nx = -uz, nz = ux, o = SP.length / 3, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (const y of [y0, y0 + h]) for (const [a, b] of c) SP.push(cx + ux * a * hl + nx * b * hw, y, cz + uz * a * hl + nz * b * hw);
      SI.push(o + 4, o + 6, o + 5, o + 4, o + 7, o + 6); // 윗면
      for (let k = 0; k < 4; k++) { const a = o + k, b = o + (k + 1) % 4; SI.push(a, b, b + 4, a, b + 4, a + 4); }
    };
    for (const [i, b] of geo.profiles.entries()) {
      const name = geo.names[i]?.[0];
      if (!name || /철교$/.test(name)) continue;
      for (const dir of [1, -1]) {
        for (const sg of [1, -1]) {
          const q = bridgeStone(geo, b, sg, dir);
          if (!q) continue;
          const { x: cx, z: cz, y, ux, uz } = q, nx = -uz, nz = ux;
          box(cx, y - .6, cz, ux, uz, 1.6, .3, 2.3);
          box(cx, y + 1.7, cz, ux, uz, 1.7, .36, .14); // 갓돌
          // 도로 쪽 면(법선 = 다리 가운데 쪽), 글자 오른쪽 방향 = (nz', -nx')
          const fx = -sg * nx, fz = -sg * nz;
          line(atlas, uv, P, U, I, name, cx + fx * .32, cz + fz * .32, fx, fz, 1.45, y + .55, .78);
        }
      }
      yield;
    }
    if (!SP.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
    g.setIndex(SI); g.computeVertexNormals();
    const stone = Object.assign(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: .85 })), { name: 'han-bridge-name-stones' });
    meshes = [stone];
    if (P.length) meshes.push(legendMesh(atlas, P, U, I, 'han-bridge-names', [.12, .12, .13], 0));
    for (const m of meshes) scene.add(m);
  }
  const work = build();
  const run = () => {
    const start = performance.now();
    do {
      if (work.next().done) { ticket = 0; return; }
    } while (performance.now() - start < 1);
    ticket = nextTurn(run);
  };
  ticket = nextTurn(run);
  return {
    update() {},
    dispose() {
      dropTurn(ticket);
      meshes[0]?.material.dispose();
      for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); }
      meshes = [];
    },
  };}

// The planting and furniture timers share the same park footprints. Keep
// them together, with room beyond the outermost trees for the distant view.
export function watchSeoulParks(deps, scene) {
  let visit, sp, ppl, campus;
  function leave() {
    visit?.abort();
    sp?.dispose(); ppl?.dispose();
    visit = sp = ppl = null;
  }
  const detach = followNearby(scene, { period: 1, scan(p, below) {
    const distance = below ? Infinity : Math.max(Math.abs(p.x), Math.abs(p.z));
    const gap = below ? Infinity : Math.max(33120 - p.x, p.x - 35200, 131500 - p.z, p.z - 133800);
    if (visit && (campus ? gap > 550 : distance > 30000)) leave();
    if (!visit && gap <= 260) {
      campus = true;
      visit = new AbortController();
      const { signal } = visit;
      Promise.all([import('./park-planting.js'), import('./kaist-verges.js')]).then(([parks, verges]) => {
        if (!signal.aborted) ppl = parks.createParkPlanting(deps, scene, signal, verges);
      }, () => { if (!signal.aborted) leave(); });
    }
    if (!visit && distance <= 25000) {
      campus = false;
      visit = new AbortController();
      const { signal } = visit;
      import('./small-parks-seoul.js').then(m => {
        if (!signal.aborted) sp = m.createSmallParksSeoul(deps, scene, signal);
      }, () => {});
      import('./park-planting.js').then(m => {
        if (!signal.aborted) ppl = m.createParkPlanting(deps, scene, signal);
      }, () => {});
    }
    return !!visit;
  } });
  return () => { detach(); leave(); };
}

// 고층 건물 꼭대기 이름(public/data/tower-names.json, scripts/build-tower-names.mjs, OSM 건물 이름): 폭 14 m 넘는 벽마다 꼭대기 바로 아래 흰 글자(밤에 은은히 빛남)
//   이름만 데이터, 글자 크기,위치,색은 추정(estimated). 플레이어 1.6 km 안, 250 m 움직일 때마다 다시 만듦, 메시 1개
// 고층 이름과 함께 송전탑,송전선(power-lines.js), 버스정류장 글자(bus-boards.js), 지상 철도 선로(railways.js), 서울 밖 버스정류장 자리(korea-stops.js), 도시고속도로 출구 표지(exit-signs.js), 국도 노선 번호 표지(route-shields.js), 높이 제한 막대(height-bars.js), 정지,양보 표지(stop-signs.js), 주차 차단기(lift-gates.js), 주차장 입구 표지(parking-entrances.js)도 띄운다 (번들 쪽 호출 하나로 묶어 본 번들 크기를 늘리지 않는다)
// The festival spans 774 m along Cheonggyecheon. Load just outside
// the 1,037 m drawing radius, then leave some room on the way out.
export function watchLanterns(deps, scene, load = () => import('./cheonggye-lanterns.js')) {
  let visit, cgl;
  function leave() { visit = null; cgl?.dispose(); cgl = null; }
  const detach = followNearby(scene, { period: 1, scan(p, below) {
    const d = below ? Infinity : Math.hypot(p.x - 452, p.z + 259);
    if (visit && d > 1450) leave();
    if (!visit && d < 1200) {
      const channel = scene.getObjectByName('cheonggyecheon')?.userData.cgc?.D;
      if (channel) {
        const token = visit = {};
        load().then(m => {
          if (visit === token) cgl = m.createCheonggyeLanterns(deps, scene, channel);
        }).catch(() => { if (visit === token) leave(); });
      }
    }
    return !!visit;
  } });
  return { dispose() { detach(); leave(); } };
}

export function createTowerNames(deps, scene, heightAt) {
  const a = towerNames(deps, scene, heightAt);
  let pw = null, bb = null, rw = null, ks = null, ex = null, rs = null, hb = null, ss = null, lg = null, pe = null, me = null, kt = null, dead = 0;
  import('./power-lines.js').then(m => { if (!dead) pw = m.createPowerLines(deps, scene, heightAt); }, () => {});
  import('./bus-boards.js').then(m => { if (!dead) bb = m.createBusBoards(deps, scene); }, () => {});
  let loadingRails = true;
  import('./railways.js').then(m => {
    if (!dead) rw = m.createRailways(deps, scene, heightAt);
  }, () => {}).finally(() => { loadingRails = false; });
  import('./korea-stops.js').then(m => { if (!dead) ks = m.createKoreaStops(scene); }, () => {});
  import('./exit-signs.js').then(m => { if (!dead) ex = m.createExitSigns(deps, scene, heightAt); }, () => {});
  import('./route-shields.js').then(m => { if (!dead) rs = m.createRouteShields(deps, scene, heightAt); }, () => {});
  import('./lift-gates.js').then(m => { if (!dead) lg = m.createLiftGates(deps, scene, heightAt); }, () => {});
  import('./parking-entrances.js').then(m => { if (!dead) pe = m.createParkingEntrances(deps, scene, heightAt); }, () => {});
  import('./height-bars.js').then(m => { if (!dead) hb = m.createHeightBars(deps, scene, heightAt); }, () => {});
  import('./stop-signs.js').then(m => { if (!dead) ss = m.createStopSigns(deps, scene, heightAt); }, () => {});
  // [BLDG-B] regional metro entrance canopies (metro-entrances.js; it also follows the player by itself)
  import('./metro-entrances.js').then(m => { if (!dead) me = m.createMetroEntrances(deps, scene, heightAt); }, () => {});
  // [BLDG-B] regional KTX station arrivals (ktx-stations.js) watch the regional trains that railways.js runs
  scene.userData.trainsApi = () => rw?.trains;
  // [BLDG-A] V75 drawn track and pier spots for the shot spawn clearance (src/lazy-entry.js)
  scene.userData.railNear = {
    prepare: (x,z) => rw?.prepare(x,z),
    get busy() { return loadingRails || !!rw?.busy; },
    trainPose: p => rw?.trainPose(p), track: (x, z, r) => rw?.trackNear?.(x, z, r) || null, piers: (x, z, r) => rw?.piersNear?.(x, z, r) || [], deck: (x, z, r) => rw?.deckNear?.(x, z, r) || null, slab: (x, z) => rw?.slabAt?.(x, z) || null, segs: (x0, z0, x1, z1) => rw?.segs?.(x0, z0, x1, z1) || [], decks: (x0, z0, x1, z1) => rw?.decks?.(x0, z0, x1, z1) || [], get version() { return rw?.version || 0; }, get lowPlatforms() { return rw?.lowPlatforms || []; } };
  // benches, track numbers and boards on the low main line platforms (rail-platforms.js)
  let rpf = null;
  import('./rail-platforms.js').then(m => { if (!dead) rpf = m.createRailPlatforms(deps, scene); }, () => {});
  // [BLDG-A] V75 regional KTX station halls (station-halls.js, station-halls.json; it follows the player by itself)
  let sh = null;
  import('./station-halls.js').then(m => { if (!dead) sh = m.createStationHalls(deps, scene, heightAt); }, () => {});
  // small stations outside Seoul: roof, entrance and name (small-stations/index.js; it follows the player by itself)
  let sst = null;
  import('./small-stations/index.js').then(m => { if (!dead) sst = m.createSmallStations(deps, scene, heightAt); }, () => {});
  // hand built surroundings of the well known places of Busan (busan-places.js): each one loads when the player comes near
  let bus = null;
  import('./busan-places.js').then(m => { if (!dead) bus = m.createBusanPlaces(scene); }, () => {});
  // sand, parasols and bathers of the beaches (public/beach): a region's list loads near its coast
  let bch = null;
  import('../beach/index.js').then(m => { if (!dead) bch = m.createBeaches(scene); }, () => {});
  // Gwanghwamun winter light festival market (winter-festa.js): only in the festival window of the city news and near the square
  let wf = null;
  import('./winter-festa.js').then(m => { if (!dead) wf = m.createWinterFesta(deps, scene, heightAt); }, () => {});
  import('./ktx-stations.js').then(m => { if (!dead) kt = m.createKtxStations(deps, scene, heightAt); }, () => {});
  // Gangnam-daero media pole screens (media-poles.js, it finds the landmark by itself): moving full colour content on the landmark's own material
  let mp = null;
  import('./media-poles.js').then(m => { if (!dead) mp = m.createMediaPoles(scene, deps.THREE); }, () => {});
  // rubbish bags, cardboard and food bins at shop fronts between evening and the overnight collection (night-trash.js)
  let nt = null;
  import('./night-trash.js').then(m => { if (!dead) nt = m.createNightTrash(deps, scene); }, () => {});
  // fallen leaves in tree pits and kerb gutters by the date (fallen-leaves.js)
  let flv = null;
  import('./fallen-leaves.js').then(m => { if (!dead) flv = m.createFallenLeaves(deps, scene); }, () => {});
  // stuck-on bills, scraped paper and notices on streetlight posts (pole-stickers.js)
  let pst = null;
  import('./pole-stickers.js').then(m => { if (!dead) pst = m.createPoleStickers(deps, scene); }, () => {});
  // no-smoking floor marks in front of subway exits (exit-nosmoke.js)
  let ens = null;
  import('./exit-nosmoke.js').then(m => { if (!dead) ens = m.createExitNoSmoke(deps, scene); }, () => {});
  // standing menu boards, parcel boxes, drink crates and shared e-scooters in front of real shops (street-clutter.js)
  let scl = null;
  import('./street-clutter.js').then(m => { if (!dead) scl = m.createStreetClutter(deps, scene); }, () => {});
  // pad-mounted transformer and switch cabinets on pavements where lines run underground (ground-boxes.js)
  let gb = null;
  import('./ground-boxes.js').then(m => { if (!dead) gb = m.createGroundBoxes(deps, scene); }, () => {});
  // street decoration landmarks: fold pieces that stand on the carriageway, make the remaining posts solid (street-clear.js)
  let sc = null;
  import('./street-clear.js').then(m => { if (!dead) sc = m.createStreetClear(deps, scene); }, () => {});
  // yellow gas risers and meters on villa walls, convex mirrors at alley mouths (alley-life.js)
  let al = null;
  import('./alley-life.js').then(m => { if (!dead) al = m.createAlleyLife(deps, scene); }, () => {});
  // sharp building names with raised letters on the modelled Gangnam blocks (hero-signs.js)
  let hs = null;
  import('./hero-signs.js').then(m => { if (!dead) hs = m.createHeroSigns(scene, deps.THREE); }, () => {});
  // lit tenant signs on upper floors (floor-signs.js)
  // The first walk needs the shop under each sign even while the larger
  // wall-parts import is still fetching museums, caves and other local scenes.
  let fls = null, shops = null;
  import('./storefronts.js').then(m => { if (!dead) shops = m.createStorefronts(deps, scene); }, () => {});
  import('./floor-signs.js').then(m => { if (!dead) fls = m.createFloorSigns(deps, scene); }, () => {});
  // recessed windows, shop window bars and tower mullions near the camera (wall-parts.js)
  let fr = null;
  import('./wall-parts.js').then(m => { if (!dead) fr = m.createWallParts(deps, scene); }, () => {});
  // school zone fences, signs and road markings (school-zone.js)
  let sz = null;
  import('./school-zone.js').then(m => { if (!dead) sz = m.createSchoolZone(deps, scene); }, () => {});
  // news stands and shoe repair booths on pavements by subway exits (street-kiosks.js)
  let kb = null;
  import('./street-kiosks.js').then(m => { if (!dead) kb = m.createStreetKiosks(deps, scene); }, () => {});
  // traditional market entrance gates in Seoul (market-gates-seoul.js)
  let mg = null;
  import('./market-gates-seoul.js').then(m => { if (!dead) mg = m.createMarketGatesSeoul(deps, scene); }, () => {});
  // main gates and front doors of the new apartment estates (estate-gates.js)
  let egt = null;
  import('./estate-gates.js').then(m => { if (!dead) egt = m.createEstateGates(deps, scene); }, () => {});
  // ribs, sign boards, cloth, goods and night light on the covered market streets of the street models (market-arcade-look.js)
  let mal = null;
  import('./market-arcade-look.js').then(m => { if (!dead) mal = m.createMarketArcadeLook(deps, scene); }, () => {});
  const leaveParks = watchSeoulParks(deps, scene);
  // outdoor air conditioner units in front of real shops (shop-ac.js)
  let acu = null;
  import('./shop-ac.js').then(m => { if (!dead) acu = m.createShopAc(deps, scene); }, () => {});
  // plastic tables and parasols in front of convenience stores (conv-tables.js)
  let cvt = null;
  import('./conv-tables.js').then(m => { if (!dead) cvt = m.createConvTables(deps, scene); }, () => {});
  // shelters and fences on the median bus stops (median-stops.js)
  import('./median-stops.js').then(m => { if (!dead) m.createMedianStops(deps, scene, () => dead); }, () => {});
  // folded crosswalk shades of Seocho dressed as Christmas trees, December and January (shade-trees.js)
  import('./shade-trees.js').then(m => { if (!dead) m.createShadeTrees(deps, scene, () => dead); }, () => {});
  // speed humps in alleys and school zones (speed-humps.js)
  let shp = null;
  import('./speed-humps.js').then(m => { if (!dead) shp = m.createSpeedHumps(deps, scene); }, () => {});
  // designated banner boards on main road pavements (banner-boards.js)
  let bnb = null;
  import('./banner-boards.js').then(m => { if (!dead) bnb = m.createBannerBoards(deps, scene); }, () => {});
  // winter snack stalls by subway exits, in season and open hours (winter-stalls.js)
  let wst = null;
  import('./winter-stalls.js').then(m => { if (!dead) wst = m.createWinterStalls(deps, scene); }, () => {});
  // street stalls of Hongdae, Yeongjung-ro and Noryangjin (town-stalls.js)
  let tst = null;
  import('./town-stalls.js').then(m => { if (!dead) tst = m.createTownStalls(deps, scene); }, () => {});
  // storm drain grates and manhole covers in the road (road-covers.js)
  let rcv = null;
  import('./road-covers.js').then(m => { if (!dead) rcv = m.createRoadCovers(deps, scene); }, () => {});
  // speed limit signs from the per road limits (speed-signs.js)
  let ssg = null;
  import('./speed-signs.js').then(m => { if (!dead) ssg = m.createSpeedSigns(deps, scene); }, () => {});
  // winter LED strings on shopping street trees in the evening (tree-lights.js)
  let tlt = null;
  import('./tree-lights.js').then(m => { if (!dead) tlt = m.createTreeLights(deps, scene); }, () => {});
  // national flags on the street lights of main roads around national days (street-flags.js)
  let sfl = null;
  import('./street-flags.js').then(m => { if (!dead) sfl = m.createStreetFlags(deps, scene); }, () => {});
  // detailed street trees near the viewer (street-trees.js)
  let stt = null;
  import('./street-trees.js').then(m => { if (!dead) stt = m.createStreetTrees(deps, scene); }, () => {});
  // city buses and charging roofs standing in Seoul's public bus depots (bus-depots.js)
  let bdp = null;
  import('./bus-depots.js').then(m => { if (!dead) bdp = m.createBusDepots(deps, scene, heightAt); }, () => {});
  // Seoul Plaza winter skating rink on the lawn, in its season and opening hours (plaza-rink.js)
  let prk = null;
  import('./plaza-rink.js').then(m => { if (!dead) prk = m.createPlazaRink(deps, scene, heightAt); }, () => {});
  const lanterns = watchLanterns(deps, scene);
  // Cheonggyecheon walls, water, banks, stones, stairs and railings up close (cheonggye-stream.js)
  let cgs = null, sbs = null;
  import('./cheonggye-stream.js').then(m => { if (!dead) { cgs = m.createCheonggyeStream(deps, scene); sbs = m.createCheonggyeStream(deps, scene, 'seongbukcheon'); } }, () => {});
  // cherry trees and ginkgos along Seongbukcheon (stream-trees.js)
  let stw = null;
  import('./stream-trees.js').then(m => { if (!dead) stw = m.createStreamTrees(scene); }, () => {});
  // tables in front of the cafes along Seongbukcheon (stream-cafes.js)
  let stc = null;
  import('./stream-cafes.js').then(m => { if (!dead) stc = m.createStreamCafes(deps, scene); }, () => {});
  // benches of the little park at exits 5 and 6 of Bomun station (bomun-park.js)
  let bmp = null;
  import('./bomun-park.js').then(m => { if (!dead) bmp = m.createBomunPark(deps, scene); }, () => {});
  // the paved cycle path from the Cheonggyecheon to Ttukseom (riverside-cycle.js)
  let rcy = null;
  import('./riverside-cycle.js').then(m => { if (!dead) rcy = m.createRiversideCycle(deps, scene); }, () => {});
  // plaza planters follow the season: no flowers or potted tree leaves in the bare months (plaza-season.js)
  let pzs = null;
  import('./plaza-season.js').then(m => { if (!dead) pzs = m.createPlazaSeason(deps, scene); }, () => {});
  // river banks, streams, park and hill details in one shared mesh (public/nature)
  let nat = null;
  import('../nature/index.js').then(m => { if (!dead) nat = m.createNature(deps, scene); }, () => {});
  // what a visitor can do at the attractions along the Han River (public/sights)
  let sgt = null;
  import('../sights/index.js').then(m => { if (!dead) sgt = m.createSights(scene); }, () => {});
  // lamps under elevated rail viaducts lighting the street below at night (viaduct-lights.js)
  let vdl = null;
  import('./viaduct-lights.js').then(m => { if (!dead) vdl = m.createViaductLights(deps, scene); }, () => {});
  // stop signs, height bars, parking entrances and mapped humps outside Seoul (road-furniture.js), from the first visit there
  let rf = null, rfAsked = false;
  const rfTick = setInterval(() => {
    const P = globalThis.__game?.st?.pos;
    if (dead) clearInterval(rfTick);
    if (dead || rfAsked || !P || inSeoul(P.x, P.z)) return;
    rfAsked = true;
    import('./road-furniture.js').then(m => { clearInterval(rfTick); if (!dead) rf = m.createRoadFurniture(deps, scene, heightAt); }, () => { rfAsked = false; });
  }, 1000);
  // 소품 재배치 한 번에 다섯 모듈을 다 돌리면 한 프레임이 길어지므로 한 프레임에 하나씩 차례로 돌린다
  let q = [], raf = 0;
  const step = () => { raf = 0; const f = q.shift(); if (dead) return; f?.(); if (q.length) raf = nextTurn(step); };
  return { get busy() { return !!(raf || a.busy || bb?.busy); }, update(px, pz) {
    a.update(px, pz);
    q = [() => pw?.update(px, pz), () => bb?.update(px, pz), () => rw?.update(px, pz), () => ks?.update(px, pz), () => ex?.update(px, pz), () => rs?.update(px, pz), () => hb?.update(px, pz), () => ss?.update(px, pz), () => lg?.update(px, pz), () => pe?.update(px, pz), () => me?.update(px, pz)];
    if (!raf) raf = nextTurn(step);
  }, dispose() { dropTurn(raf); q = []; dead = 1; nat?.dispose(); sgt?.dispose(); pzs?.dispose(); prk?.dispose(); lanterns.dispose(); cgs?.dispose(); sbs?.dispose(); rcy?.dispose(); stw?.dispose(); stc?.dispose(); bmp?.dispose(); sfl?.dispose(); a.dispose(); sh?.dispose(); sst?.dispose(); bus?.dispose(); bch?.dispose(); wf?.dispose(); delete scene.userData.railNear; pw?.dispose(); bb?.dispose(); rw?.dispose(); ks?.dispose(); ex?.dispose(); rs?.dispose(); hb?.dispose(); ss?.dispose(); lg?.dispose(); pe?.dispose(); me?.dispose(); kt?.dispose(); rpf?.dispose(); mp?.dispose(); hs?.dispose(); fls?.dispose(); shops?.dispose(); nt?.dispose(); scl?.dispose(); ens?.dispose(); pst?.dispose(); flv?.dispose(); gb?.dispose(); sc?.dispose(); al?.dispose(); fr?.dispose(); sz?.dispose(); kb?.dispose(); mg?.dispose(); egt?.dispose(); mal?.dispose(); leaveParks(); acu?.dispose(); cvt?.dispose(); shp?.dispose(); bdp?.dispose(); bnb?.dispose(); wst?.dispose(); tst?.dispose(); rcv?.dispose(); ssg?.dispose(); tlt?.dispose(); stt?.dispose(); vdl?.dispose(); clearInterval(rfTick); rf?.dispose(); scene.userData.trainsApi = null; } };
}
// is the wall behind a tower name solid at the letters' bottom edge (1.2 m in, at the middle and both ends of the line)?
export const wallSolid = (coll, cx, cz, nx, nz, d, hw, yb) => [0, -.6, .6].every(f => !!coll.push({ x: cx + nx * (d - 1.2) - nz * hw * f, z: cz + nz * (d - 1.2) + nx * hw * f }, .05, yb));
const paleHex = c => [1, 3, 5].reduce((s, i, k) => s + parseInt(c.slice(i, i + 2), 16) * [.2126, .7152, .0722][k], 0) > 165;
// Places [x, z, radius] of the registered walls too pale for white letters. The first entry that covers a place decides, as for the walls.
export function paleWalls({ buildings }) {
  const at = buildings.map(b => [(b.lon - 126.978) * 88237.38, (37.5665 - b.lat) * 110950, b.r, b.style !== 'glass' && paleHex(b.wall)]);
  return (x, z) => !!at.find(a => (a[0] - x) ** 2 + (a[1] - z) ** 2 < a[2] ** 2)?.[3];
}
function towerNames({ atlas, line, legendMesh }, scene, heightAt) {
  let pale = () => false, D = [], mesh = null, key = '', raf = 0, away = null;
  const uv = [0, 0, 0, 0];
  fetch(new URL('data/tower-names.json', document.baseURI)).then(r => r.json()).then(a => { D = a.concat(D); key = ''; }, () => {});
  fetch(new URL('data/building-colors.json', document.baseURI)).then(r => r.json()).then(a => { pale = paleWalls(a); key = ''; }, () => {});
  // walls of the shopping streets near the player come by area (street-areas.js)
  const own = streetWalls(([x, z, wall, , , code]) => [x, z, code < 400 && paleHex(wall)]), paleAt = (x, z) => { const a = own.rows(x, z, 5).find(a => (a[0] - x) ** 2 + (a[1] - z) ** 2 < 4); return a ? a[2] : pale(x, z); };
  return {
    get busy() { return !!raf; },
    update(px, pz) {
      // the first step outside the Seoul map brings the tower names of the other provinces (building-names/towers.js)
      const chunks = globalThis.__game?.manifest?.chunks;
      if (!away && chunks && !chunks[Math.floor(px / 500) + ',' + Math.floor(pz / 500)]) away = import('./building-names/towers.js').then(m => m.loadTowers()).then(a => { D = D.concat(a); }, () => { setTimeout(() => { away = null; }, 15e3); });
      // the solid check below needs the buildings of the chunks around: build again as chunks arrive
      const k = D.length + ',' + Math.round(px / 250) + ',' + Math.round(pz / 250) + ',' + ((globalThis.__game?.streamer?.committedCount | 0) >> 3);
      if (k == key) return;
      key = k;
      const n = own.rows(px, pz, 900).length; own.want(px, pz, 900)?.then(() => { if (own.rows(px, pz, 900).length > n) key = ''; });
      // 글자 만들기는 프레임마다 4 ms씩(rAF), 다 되면 옛 메시와 바꾼다
      const g = build(px, pz); dropTurn(raf);
      const run = () => { const t0 = performance.now(); let r; do r = g.next(); while (!r.done && performance.now() - t0 < 4); raf = r.done ? 0 : nextTurn(run); };
      run();
    },
    dispose() { dropTurn(raf); mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; D = []; },
  };
  function* build(px, pz) {
      const P = [], U = [], I = [], dark = [];
      for (const [cx, cz, ux, uz, a, b, h, t] of D) {
        if ((cx - px) ** 2 + (cz - pz) ** 2 > 2.56e6) continue;
        yield;
        const g = heightAt(cx, cz), coll = globalThis.__game?.streamer?.collider, from = P.length;
        // 네 벽: 긴 축 끝(폭 2b), 짧은 축 끝(폭 2a)
        for (const [nx, nz, d, hw] of [[ux, uz, a, b], [-ux, -uz, a, b], [-uz, ux, b, a], [uz, -ux, b, a]]) {
          if (hw < 7) continue;
          const th = Math.min(5, Math.max(2.2, hw * .18));
          // the name hangs on a wall that is really there: a drawn building (or landmark) must be solid 1.2 m behind the letters, at their
          //   bottom edge, at the middle and both ends of the line (a building rebuilt lower, replaced or not loaded leaves no name in the sky)
          if (coll?.push && !wallSolid(coll, cx, cz, nx, nz, d, hw, g + h - th - 1.6)) continue;
          line(atlas, uv, P, U, I, t, cx + nx * (d + .15), cz + nz * (d + .15), nx, nz, hw * .8, g + h - th - 1.6, th);
        }
        if (P.length > from && paleAt(cx, cz)) dark.push(from, P.length);
      }
      mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null;
      if (!P.length) return;
      mesh = legendMesh(atlas, P, U, I, 'tower-names', [.96, .96, .94], .55);
      // on a pale wall the letters are dark metal
      for (let i = 0; i < dark.length; i += 2) mesh.geometry.attributes.color.array.fill(.06, dark[i], dark[i + 1]);
      scene.add(mesh);
  }
}
