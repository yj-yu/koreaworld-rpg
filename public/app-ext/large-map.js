// The large map, fetched when it is first opened or a search shows its picture (src/map.js).
// The small map, the search list and the choice of a destination stay in the bundle.
import { paintSeoul, readyPicture } from './seoul-atlas.js';

const { min: Mn, max: Mx, floor: Mf, ceil: Mc, round: Mr, abs: Ma, hypot: Mh, PI } = Math;

// lib: helpers of the bundle. world: what the small map knows, with live getters for all that changes in play.
export default function largeMap(lib, world) {
  const { mkCv, mkEl, assetUrl, loadRegional, newWorker } = lib;
  const { manifest, streamer, cfg, SCOPES, api, big, bg, seoulLc, merged, lmPins, toXZ, inBox, scopeAt, pushG, placeText, txt, dot, goals, emit, setScope } = world;
  const { c: C, ord: ORDER, font: FONT, s: S } = cfg, B = SCOPES[S[21]], O = manifest.origin;
  const bigBases = new Map();
  const dimsOf = (b, pixels = 1520) => {
    const sx = Mx(1, b.x1 - b.x0), sz = Mx(1, b.z1 - b.z0), s = Mn(.4, pixels / Mx(sx, sz)), w = Mx(64, Mc(sx * s)), h = Mx(64, Mc(sz * s));
    return { b, s, w, h, px: Mx(.45, w / 3600) };
  };
  const strokeR = (g, list, X, Z, sc, sw, fc, fw) => {
    g.beginPath();
    for (const r of list) { g.moveTo(X(r[2]), Z(r[3])); for (let i = 4; i + 1 < r.length; i += 2) g.lineTo(X(r[i]), Z(r[i + 1])); }
    if (sc) { g.strokeStyle = sc; g.lineWidth = sw; g.stroke(); }
    g.strokeStyle = fc; g.lineWidth = fw; g.stroke();
  };

  let regional, regionalBase;
  function redrawRegion() {
    if(regionalBase) regionalBase.cv.width=0;
    regionalBase=null;
    if(api.bigOpen && regional?.active) draw(world.st,true);
  }
  // Night atlas shared by the full map and search.
  const atlas = ['#1b2a3e','#245579','#172337','#172337','#ffc961','#61819b','#122035','#17273a','#6e8ca7','#091728','#0b182b','#b7dfff','#bfe3c6','#92acc2','#cedff1','#ffe195','#ffda83','#bfdbfe','#bbf7d0','#c3d6e8'];
  const streets = ['#698ba6','#567790','#475f78','#39516b','#30445b','#30445b','#30445b','#30445b','#4982ac'];
  // Keep clicks tied to the visible image even while newly streamed stations
  // invalidate the cached base for the next draw.
  let displayed;
  const markers = [];
  // The large Seoul map is painted once, straight onto the visible canvas. Everything that moves goes on
  // a second canvas that covers only the part on screen, so no copy of the whole map is kept (54 MB on a phone).
  let pen = bg, top, seen;
  function cover(base) {
    const view = big.parentElement, k = base.w / (big.clientWidth || base.w);
    if (!top) {
      top = mkEl('canvas', {});
      top.style.cssText = 'position:absolute;pointer-events:none;margin:0;max-width:none;max-height:none';
      big.after(top);
      view.addEventListener('scroll', () => {
        if (!seen || !world.st?.pos) return;
        const [l,t,r,b] = part(displayed,0);
        if (l < seen[0] || t < seen[1] || r > seen[2] || b > seen[3]) drawMarks(displayed,world.st);
      }, { passive: true });
    }
    seen = part(base,.25);
    const [l,t,r,b] = seen, w = Mx(1,r-l), h = Mx(1,b-t);
    top.width = w; top.height = h;
    top.style.display = 'block';
    top.style.left = big.offsetLeft + l/k + 'px'; top.style.top = big.offsetTop + t/k + 'px';
    top.style.width = w/k + 'px'; top.style.height = h/k + 'px';
    pen = top.getContext('2d');
    pen.translate(-l,-t);
  }
  // The visible part of the map in its own pixels, with a margin in screens.
  function part({w,h}, margin) {
    const view = big.parentElement, k = w / (big.clientWidth || w);
    const cut = (from,size,all) => [Mx(0,Math.floor((from-size*margin)*k)),Mn(all,Math.ceil((from+size*(1+margin))*k))];
    const [l,r] = cut(view.scrollLeft-big.offsetLeft,view.clientWidth,w), [t,b] = cut(view.scrollTop-big.offsetTop,view.clientHeight,h);
    return [l,t,r,b];
  }
  function uncover() {
    seen = null; pen = bg;
    if (top) { top.width = top.height = 1; top.style.display = 'none'; }
  }
  function marker(x, y, r, color, here) {
    markers.push({ x, y, r, here });
    if (!here) return dot(pen,x,y,r,color);
    pen.save();
    pen.translate(x,y);
    pen.rotate(PI - (world.st.yaw || 0));
    pen.lineJoin = 'round';
    pen.beginPath();
    pen.moveTo(0,-1.8*r);
    pen.lineTo(1.32*r,1.4*r);
    pen.lineTo(0,.73*r);
    pen.lineTo(-1.32*r,1.4*r);
    pen.closePath();
    pen.fillStyle = '#fff';
    pen.strokeStyle = '#172840';
    pen.lineWidth = .42*r;
    pen.shadowColor = '#17284070';
    pen.shadowBlur = r*.75;
    pen.stroke();
    pen.fill();
    pen.restore();
  }
  // The chosen place: a pin whose tip stands on the spot.
  function pinAt(x, y, r) {
    markers.push({ x, y:y-1.7*r, r:1.3*r, tx:x, ty:y });
    pen.save();
    pen.translate(x,y);
    pen.lineJoin = 'round';
    pen.beginPath();
    pen.moveTo(0,0);
    pen.bezierCurveTo(-.35*r,-.6*r,-r,-1.05*r,-r,-1.75*r);
    pen.arc(0,-1.75*r,r,PI,0);
    pen.bezierCurveTo(r,-1.05*r,.35*r,-.6*r,0,0);
    pen.closePath();
    pen.shadowColor = '#17284090';
    pen.shadowBlur = .7*r;
    pen.lineWidth = .5*r;
    pen.strokeStyle = '#fff';
    pen.stroke();
    pen.shadowBlur = 0;
    pen.fillStyle = '#2563eb';
    pen.fill();
    pen.beginPath();
    pen.arc(0,-1.75*r,.38*r,0,7);
    pen.fillStyle = '#fff';
    pen.fill();
    pen.restore();
  }
  function drawMarks(base, st, list = goals()) {
    markers.length = 0;
    if (base.cv !== big) uncover();
    if (!st) return base.cv === big && uncover();
    if (base.cv === big) cover(base);
    const X = x => (x - base.b.x0) * base.s, Z = z => (z - base.b.z0) * base.s;
    for (const f of window.__mapLayers || []) try { f(pen, X, Z, world.scope); } catch {} // 번들 밖 층 (public/god/ripple.js 마음의 빛)
    for (const [g] of list) {
      const way = api.street(g);
      if (!way) continue;
      pen.save();
      pen.lineJoin = pen.lineCap = 'round';
      pen.beginPath();
      way.pts.forEach((p,i) => i ? pen.lineTo(X(p[0]),Z(p[1])) : pen.moveTo(X(p[0]),Z(p[1])));
      for (const [width,color] of [[8,'#fff'],[5,'#2563eb']]) { pen.lineWidth = width*base.scale; pen.strokeStyle = color; pen.stroke(); }
      pen.restore();
    }
    for (const [col, r, p] of [[C[21], 6, st.car?.pos], ['#519dff', 8, st.pos]]) {
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
      marker(X(p.x), Z(p.z), r * base.scale, col, p === st.pos);
    }
    // Concentric markers keep both colours when two goals share a street.
    const dots = [], size = world.scope === S[23] ? 8 : 13;
    for (const [g,color] of list) {
      const x = X(g.x), y = Z(g.z);
      if (g === api.phoneGoal) continue;
      const close = dots.find(p=>Mh(x-p.x,y-p.y)<size*1.65);
      if (close) close.colors.push(color);
      else dots.push({ x,y,colors:[color] });
    }
    for (const {x,y,colors} of dots) {
      for (let i=colors.length-1;i>=0;i--) marker(x,y,size*(1+i*.72),colors[i]);
    }
    if (api.aim) pinAt(X(api.aim.x),Z(api.aim.z),11*base.scale);
    if (list.some(([g]) => g === api.phoneGoal)) pinAt(X(api.phoneGoal.x),Z(api.phoneGoal.z),11*base.scale);
  }
  let terrain, ground, plain, lost, transit, seoulStops, annotations, loading, disposed;
  // The ground of Seoul, a picture of 3901 x 3301.
  //   ground: a bitmap for the next painting of the Seoul map. It is decoded off the main thread (seoul-atlas.js readyPicture) and
  //     closed as soon as the map is painted: decoded it is 51 MB, which nothing holds while the city is drawn. Every later painting
  //     (the map opened again, the window resized, the language changed) shows the coarse ground first and asks for it anew.
  //   terrain: an image element. The country map paints from it, again with every move. It stays once it has come, as it always
  //     did: the browser drops and decodes it as it sees fit.
  //   plain: bitmaps are not used here (a touch device, an old browser, a decode that failed): the Seoul map paints from terrain too.
  //   lost: the picture did not come. It is not asked for again before the map is opened once more.
  //   holdTo: the map was opened and the bitmap is a fifth of a second away. Until it comes the canvas shows the bare coarse ground
  //     (bareGround) and the map is painted once, with the fine one, as it was before bitmaps. A picture that takes longer than HOLD
  //     (the first download) no longer holds the map back: it is painted with the coarse ground and again when the fine one is there.
  const HOLD = 400;
  let holdTo = 0, bare = false;
  const spend = () => { ground?.close(); ground = null; };
  const waits = now => now < holdTo;
  // region: for the country map. picture: the Seoul map is about to show coarse ground, or would (no painted one is kept).
  // hold: the map is being opened and may wait a moment for the fine ground (holdTo).
  function loadAtlas(region = false, picture = region || bigBases.get(S[21])?.coarse !== false, hold = false) {
    if (loading || disposed || typeof Image === 'undefined') return;
    const jobs = [];
    const fine = picture && (region || plain ? !terrain : !ground);
    if (fine) jobs.push(readyPicture('data/seoul-atlas.webp', globalThis, !region).then(got => {
      if (disposed) got.close?.();
      else if (got.close) ground = got;
      else { terrain = got; plain ||= !region; }
    }, () => { lost = true; }));
    if (!annotations) jobs.push(fetch('data/seoul-labels.json').then(r => r.json()).then(data => {
      if (Array.isArray(data)) annotations = data;
    }));
    if (!transit) jobs.push(fetch('data/subway-stations.json').then(r => r.json()).then(data => {
      if (data.stations && data.lines) {
        transit = data;
        seoulStops = data.stations.map(p => [p.name.replace(/역?$/,'역'),...toXZ(p.lat,p.lon),data.lines[p.lines[0]]?.color]);
      }
    }));
    if (!jobs.length) return;
    if (fine && hold) {
      holdTo = performance.now() + HOLD;
      setTimeout(() => { if (!disposed && holdTo && api.bigOpen && world.scope === S[21]) draw(world.st, true); }, HOLD + 1);
    }
    loading = Promise.allSettled(jobs).then(() => {
      loading = null; holdTo = 0;
      if (disposed) return;
      // The country map asked while the bitmap was on its way: it may ask again, for its own picture.
      if (!region && !terrain && regional) regional.requestedSeoul = false;
      bigBases.delete(S[21]);
      if (api.bigOpen && world.scope === S[21]) draw(world.st,true);
      else redrawRegion();
      spend(); // nobody painted with it: the map was closed meanwhile or shows another area
    });
  }
  function ensureBigBase(sc) {
    const C = atlas, ROAD = streets;
    const hit = bigBases.get(sc), en = !!globalThis.window?.__i18n?.on;
    const pixels = sc === S[21] ? Mn(4096, Mx(1520, Mr(big.clientWidth * Mn(1.5, window.devicePixelRatio || 1)))) : 1520;
    const dm = hit || dimsOf(SCOPES[sc], pixels), { b: MB, s: scS, w: W, h: H } = dm;
    if (hit?.en === en) return hit;
    if (hit) hit.cv.width = 0;
    const X = x => (x - MB.x0) * scS, Z = z => (z - MB.z0) * scS, isKr = sc === S[23], isSe = sc === S[21];
    const own = isSe && W > 1520 && api.bigOpen && world.scope === sc;
    const [cv, g] = own ? [big, bg] : mkCv(W, H, { alpha: false });
    if (own) { big.width = W; big.height = H; }
    g.fillStyle = C[isSe ? 0 : 1]; g.fillRect(0, 0, W, H);
    const drawLc = lc => g.drawImage(lc.c, 0, 0, lc.cw, lc.ch, X(lc.x0), Z(lc.z0), lc.cw * lc.step * scS, lc.ch * lc.step * scS);
    if (isSe) {
      const scale = W / (big.clientWidth || W);
      const { cell, x0, z0 } = manifest.grid || {};
      g.fillStyle = '#f8f7f3';
      g.fillRect(0,0,W,H);
      const picture = cell && (ground || plain && terrain);
      if (picture) {
        g.drawImage(picture,X(x0-cell/2),Z(z0-cell/2),picture.width*cell*scS,picture.height*cell*scS);
        spend();
      } else {
        const lc = seoulLc;
        g.drawImage(lc.day,X(lc.x0),Z(lc.z0),lc.cw*lc.step*scS,lc.ch*lc.step*scS);
        // The fine ground follows, also when the open map is painted again for another size or language.
        if (cell && !lost && api.bigOpen && world.scope === sc) loadAtlas(false, true);
      }
      const placed = paintSeoul(g, { X,Z,scale,s:scS,roads:world.atlasRoads || world.roads,places:merged,landmarks:lmPins,
        buildings:manifest.namedBuildings || [],font:FONT,translate:placeText,transit,toXZ,annotations,player:world.st?.pos });
      const entry = { ...dm, cv, en, placed, scale, coarse: !picture, viewW:big.clientWidth, viewH:big.clientHeight };
      bigBases.set(sc,entry);
      return entry;
    }
    if (world.country) drawLc(world.country);
    const routes = streamer?.korea?.north?.routes;
    if (isKr && !routes && world.outline && typeof Path2D === 'function') {
      g.save();
      const [x,z] = toXZ(43.25,124);
      g.translate(X(x),Z(z)); g.scale(scS*O.kx/80.9017,scS*O.kz/100);
      g.fillStyle = "#1f3f3c"; g.fill(new Path2D(world.outline));
      g.restore();
    }
    const network = routes ? world.krRoads.concat(routes) : world.krRoads;
    drawLc(seoulLc);
    g.lineCap = 'butt'; g.lineJoin = 'bevel';
    if (network.length)
      for (const c of isKr ? [1, 0] : [2, 1, 0]) {
        const lw = c === 0 ? (isKr ? 1.8 : 2.6) : c === 1 ? (isKr ? 1.15 : 1.8) : 1.2;
        strokeR(g, network.filter(r => r[0] === c && r.length >= 6), X, Z, C[c ? 3 : 2], lw + .9, C[c ? 5 : 4], lw);
      }
    if (!isKr) {
      // Bucket each road just once. The half-pixel width is already exact.
      const widths = [];
      for (const r of world.roads) if (r.length >= 6 && r[0] <= 2)
        pushG(widths[r[0]] ??= new Map(), Mx(.65, Mr(r[1] * scS * 2) / 2), r);
      for (const c of [2, 1, 0])
        for (const [lw, list] of widths[c] || []) strokeR(g, list, X, Z, C[c <= 1 ? 6 : 7], lw + 1, ROAD[c], lw);
    }
    if (manifest.boundary?.length >= 4) {
      g.strokeStyle = C[8]; g.lineWidth = Mx(1.5, (isKr ? 2.2 : 3) * dm.px); g.setLineDash(isKr ? [] : [8, 5]); g.beginPath();
      for (let i = 0; i < manifest.boundary.length; i += 2) i ? g.lineTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1])) : g.moveTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1]));
      g.closePath(); g.stroke(); g.setLineDash([]);
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    // 실제 표시 크기로 글자 폭과 여백을 계산한다. 바탕 지도에 한 번만 그린다.
    const placed = [], scale = Mx(1, W / (big.clientWidth || W), H / (big.clientHeight || H));
    const tryL = (tx, tz, t, col, bgC, sz, b = 800) => {
      const size = Mr(sz * scale), font = `${b} ${size}${FONT}`;
      t = placeText(t);
      g.font = font;
      const w = g.measureText(t).width / 2 + 5 * scale, h = size / 2 + 4 * scale;
      if (tx < w || tx > W - w || tz < h || tz > H - h ||
          placed.some(q => Ma(q.x - tx) < q.w + w && Ma(q.y - tz) < q.h + h)) return;
      placed.push({ x: tx, y: tz, w, h, label: t });
      txt(g, t, tx, tz, font, 3 * scale, bgC, col);
    };
    {
      tryL(X(0), Z(0), S[12], C[15], C[10], isKr ? 14 : 16, 900);
      const py = world.krRegions.find(r => r.countryCode === 'KP');
      if (py && inBox(MB, py.x, py.z)) tryL(X(py.x), Z(py.z), py.sigungu, C[15], C[10], 13, 900);
      for (const p of world.krPlaces) if (inBox(MB, p.x, p.z))
        tryL(X(p.x), Z(p.z), (p.kind === 'l' ? S[17] : p.kind === 'p' ? S[16] : '') + p.name.split(',')[0].trim(), C[{ l: 16, s: 17, p: 18 }[p.kind] || 5], C[10], isKr ? 11 : 12);
      for (const r of world.krRegions) if (inBox(MB, r.x, r.z))
        tryL(X(r.x), Z(r.z), isKr ? r.sigungu.split(' ')[0] : r.sigungu, C[19], C[9], isKr ? 10.5 : 11.5, 700);
    }
    const entry = { ...dm, cv, en, placed, scale, viewW: big.clientWidth, viewH: big.clientHeight }; bigBases.set(sc, entry); return entry;
  }
  function regionalMap() {
    const en=!!window.__i18n?.on;
    if(regionalBase?.en===en) return regionalBase;
    const dm=regional.view(), {w,h,b,s}=dm, [cv,g]=mkCv(w,h,{alpha:false});
    const X=x=>(x-b.x0)*s,Z=z=>(z-b.z0)*s;
    g.fillStyle='#a8d2f4';g.fillRect(0,0,w,h);
    if(world.country && (!regional.hasGround || streamer?.korea?.north?.routes)) {
      const lc=world.country;
      g.save();
      if(regional.hasGround) {
        g.beginPath();g.rect(0,0,w,Math.max(0,Z(-119000)));g.clip();
      }
      g.drawImage(lc.day,X(lc.x0),Z(lc.z0),lc.cw*lc.step*s,lc.ch*lc.step*s);
      g.restore();
    }
    if(world.outline && b.z0<0 && !streamer?.korea?.north?.routes) {
      const [x,z]=toXZ(43.25,124);
      g.save();
      g.translate(X(x),Z(z));g.scale(s*O.kx/80.9017,s*O.kz/100);
      g.fillStyle='#daebc8';g.fill(new Path2D(world.outline));g.restore();
    }
    if(s/dm.scale>.009 && b.x1>=B.x0 && b.x0<=B.x1 && b.z1>=B.z0 && b.z0<=B.z1 &&
       !terrain && !regional.requestedSeoul) {
      regional.requestedSeoul=true;
      loadAtlas(true);
    }
    const north=streamer?.korea?.north?.routes;
    const placed=regional.paint(g,dm,{
      translatePin:en ? window.__i18n.place : null,
      atlas:world.catalogue,regions:world.krRegions,places:world.krPlaces,heroes:lmPins,seoulStops,districts:merged,
      network:north?world.krRoads.concat(north):world.krRoads,translate:placeText,font:FONT,player:world.st?.pos,
      seoul(ctx,x,z,ppm) {
        if(b.x1<B.x0 || b.x0>B.x1 || b.z1<B.z0 || b.z0>B.z1) return;
        if(!terrain) return;
        const {cell,x0,z0}=manifest.grid;
        ctx.drawImage(terrain,x(x0-cell/2),z(z0-cell/2),terrain.width*cell*ppm,terrain.height*cell*ppm);
      }
    });
    return regionalBase={...dm,cv,en,placed,viewW:big.clientWidth,viewH:big.clientHeight};
  }

  // The open Seoul map while its fine ground is on the way (holdTo): the coarse ground alone, once. The map itself follows in one painting.
  function bareGround() {
    if (bare) return;
    bare = true; displayed = null; bigX = undefined;
    const dm = dimsOf(SCOPES[S[21]]), { b, s: sc } = dm, lc = seoulLc;
    if (big.width !== dm.w || big.height !== dm.h) { big.width = dm.w; big.height = dm.h; }
    bg.fillStyle = '#f8f7f3'; bg.fillRect(0, 0, dm.w, dm.h);
    bg.drawImage(lc.day, (lc.x0 - b.x0) * sc, (lc.z0 - b.z0) * sc, lc.cw * lc.step * sc, lc.ch * lc.step * sc);
  }
  let bigGoals, bigYaw, bigX, bigZ, bigCX, bigCZ;
  function draw(st = world.st, force = false) {
    const list = goals();
    let pins = '';
    for (const [g, c] of list) pins += c + Mr(g.x) + ',' + Mr(g.z) + '/' + (api.street(g)?.rev || 0);
    if (st) {
      if (!st.pos || !Number.isFinite(st.pos.x) || !Number.isFinite(st.pos.z)) return;
      world.st = st; const { x, z } = st.pos, { x: cx, z: cz } = st.car?.pos || st.pos;
      if (!force && (regional?.active ? regionalBase : bigBases.has(world.scope)) && pins === bigGoals && (world.scope !== S[21] || st.yaw === bigYaw) && x === bigX && z === bigZ && cx === bigCX && cz === bigCZ) return;
      bigYaw = st.yaw; bigGoals = pins; bigX = x; bigZ = z; bigCX = cx; bigCZ = cz;
      world.link(O.lat - z / O.kz, O.lon + x / O.kx);
    } else bigX = undefined;
    if (world.scope !== S[21] && api.bigOpen && !regional?.active) return; // the country map is on its way
    if (api.bigOpen && world.scope === S[21] && !regional?.active && waits(performance.now())) return bareGround();
    const base = displayed = regional?.active ? regionalMap() : ensureBigBase(world.scope);
    bare = false;
    if (base.cv !== big) {
      if (bigBases.get(S[21])?.cv === big) bigBases.delete(S[21]);
      if (big.width !== base.w || big.height !== base.h) {
        big.width = base.w;
        big.height = base.h;
      }
      bg.drawImage(base.cv, 0, 0);
    }
    drawMarks(base, st, list);
  }

  // Lay out and paint the chosen area in the open dialog.
  function show(st = world.st, locate = false) {
    const { scope } = world;
    bare = false;
    if (scope === S[21]) { lost = false; loadAtlas(false, undefined, true); }
    const wide = scope !== S[21];
    big.parentElement.classList.toggle('regional',wide);
    regionalBase = null;
    if (wide) {
      if (!regional) {
        loadRegional().then(m => {
          if (disposed) return;
          regional ||= m.regionalAtlas(big,assetUrl,redrawRegion,newWorker);
          if (api.bigOpen && world.scope === scope) show(st,locate);
        }).catch(e => console.warn('Country map',e));
        return;
      }
      big.style.width = '100%';
      big.style.height = '100%';
      big.style.touchAction = 'none';
      big.parentElement.scrollTop = big.parentElement.scrollLeft = 0;
      regional.reset(SCOPES[scope],scope === S[23],st?.mode === 'drive' ? st.car.pos : st?.pos,locate);
      draw(st,true);
      return;
    }
    regional?.stop();
    big.style.height = '';
    big.style.touchAction = '';
    const dm = dimsOf(SCOPES[scope]);
    if (bigBases.get(scope)?.cv !== big && (big.width !== dm.w || big.height !== dm.h)) { big.width = dm.w; big.height = dm.h; }
    window.__game?.screens?.centerMap();
    draw(st, true);
  }

  // 기기 회전이나 검색 결과로 지도의 표시 크기가 달라지면 현재 축척만 다시 계산한다.
  const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    const b = displayed;
    if (!api.bigOpen || !b || b.viewW === big.clientWidth && b.viewH === big.clientHeight) return;
    regionalBase=null; bigBases.delete(world.scope); draw(world.st, true);
  }) : null;
  resize?.observe(big);
  let down;
  big.onpointerdown = e => { down = e; };
  big.onclick = e => {
    if (e.defaultPrevented) return;
    if (e.detail && down && Mh(e.clientX - down.clientX, e.clientY - down.clientY) > 8) return;
    const r = big.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return;
    const dm = displayed;
    if (!dm) return;
    const u = (e.clientX - r.left) / r.width * dm.w, v = (e.clientY - r.top) / r.height * dm.h;
    const x = u / dm.s + dm.b.x0, z = v / dm.s + dm.b.z0;
    if(regional?.active && !inBox(SCOPES[world.scope],x,z)) return;
    for (const f of window.__mapHits || []) { const h = f(x, z, dm.w / dm.s / r.width); if (h) return emit(h.x, h.z, h.label); } // 번들 밖 층의 점 누르기 (public/god/heart.js)
    // A name can span many kilometres. Only snap to labels actually painted at this scale.
    const hit = markers.findLast(p => Mh(u - p.x, v - p.y) <= p.r) ||
      dm.placed.find(p => p.stop ? Mh(u-p.x,v-p.y) <= p.w : Ma(u - p.x) < p.w - 4 * dm.scale && Ma(v - p.y) < p.h - 3 * dm.scale);
    // The player marker covers nearby streets. Keep the exact aim under it.
    if (hit && !hit.here) emit((hit.tx ?? hit.x) / dm.s + dm.b.x0, (hit.ty ?? hit.y) / dm.s + dm.b.z0, hit.label);
    else emit(x, z);
  };
  const onWheel = e => {
    if (!api.bigOpen) return;
    e.preventDefault();
    if(regional?.active) {
      const rect=big.getBoundingClientRect();
      regional.zoom(e.deltaY>0?-1:1,(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
      return;
    }
    const next = ORDER[Mn(2, Mx(0, ORDER.indexOf(world.scope) + (e.deltaY > 0 ? 1 : -1)))];
    if (next !== world.scope) setScope(next);
  };
  big.addEventListener('wheel', onWheel, { passive: false });

  return {
    draw, show,
    atlas(x,z) { return ensureBigBase(scopeAt(x,z)); },
    get regional() { return regional?.active; },
    // The canvas holds a whole base, which is opaque (filled before anything else is drawn on it), and no resize has cleared it since.
    // While it also covers the window the 3D picture behind it cannot be seen (src/main.js, public/lib/panel-cover.js).
    get painted() { return !!displayed && big.width === displayed.w && big.height === displayed.h; },
    zoomRegion(step) { regional?.zoom(step); },
    centerRegion(x,z) { if (regional?.active) regional.center(x,z); },
    mapPoint(x,z) {
      const {b,s,w,h} = regional?.active ? regional.view() : dimsOf(SCOPES[world.scope]);
      return [(x-b.x0)*s/w,(z-b.z0)*s/h];
    },
    // The nearest name painted on the map, for a bare spot outside Seoul.
    nameNear(x,z,most) {
      let best = '', bd = most;
      for (const p of displayed?.placed || []) {
        const d = p.label ? Mh((p.tx ?? p.x)/displayed.s + displayed.b.x0 - x, (p.ty ?? p.y)/displayed.s + displayed.b.z0 - z) : bd;
        if (d < bd) { bd = d; best = p.label; }
      }
      return best;
    },
    // Paint these areas again the next time they are asked for.
    stale(...scopes) {
      regionalBase = null;
      for (const scope of scopes) bigBases.delete(scope);
    },
    close() {
      regional?.stop(); regionalBase = null;
      displayed = null;
      // Discard the two large zoom buffers while playing in 3D.
      big.width = 1;
      uncover();
      if (bigBases.get(S[21])?.w > 1520) {
        bigBases.get(S[21]).cv.width = 1;
        bigBases.delete(S[21]);
      }
    },
    dispose() {
      regional?.dispose();
      disposed = true;
      spend();
      resize?.disconnect();
      big.removeEventListener('wheel', onWheel);
      for (const e of bigBases.values()) { e.cv.width = 0; e.cv.height = 0; }
      bigBases.clear();
    },
  };
}
