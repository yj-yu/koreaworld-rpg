// 오리지널 파워 슈트 '스카이 슈트': 흰 장갑 + 주황 판 + 가로 바이저 + 등 제트팩 (Draw Call 배치 최적화)
import * as THREE from './three-ns.js';

export function capsuleGeo(r, len, cs = 4, rs = 10) {
  const g = new THREE.SphereGeometry(r, rs, cs * 2 + 1), p = g.attributes.position, h = len * 0.5;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (p.getY(i) > 0 ? h : -h));
  p.needsUpdate = true;
  return g;
}

// Cross sections run from feet to crown. Flat normals keep the narrow bevels
// readable at phone resolution. Each moving assembly stays in one draw call.
function shellMesh(material, draw) {
  const pos = [], color = [], c = new THREE.Color();
  const tri = (a, b, d) => {
    pos.push(...a, ...b, ...d);
    for (let i = 0; i < 3; i++) color.push(c.r, c.g, c.b);
  };
  function sweep(tint, rings) {
    c.setHex(tint);
    const n = rings[0].length;
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i-1], b = rings[i];
      for (let j = 0; j < n; j++) {
        const k = (j+1)%n;
        tri(a[j], a[k], b[k]); tri(b[k], b[j], a[j]);
      }
    }
    const a = rings[0], b = rings[rings.length - 1];
    for (let i = 2; i < n; i++) {
      tri(a[0], a[i], a[i-1]); tri(b[0], b[i-1], b[i]);
    }
  }
  // y, half width, half depth, fore/aft offset, lateral offset
  const band = (tint, rows, n = 8) => sweep(tint, rows.map(([y, w, d, z = 0, x = 0]) =>
    Array.from({ length: n }, (_, j) => {
      const a = (j + .5) * 2 * Math.PI / n;
      return [x + w * Math.sin(a), y, z + d * Math.cos(a)];
    })));
  const plate = (tint, z, depth, xy, side = 1, bevel = .88) => {
    let x = 0, y = 0, area = 0;
    for (let i = 0; i < xy.length; i += 2) {
      x += xy[i]; y += xy[i+1];
      area += xy[i] * xy[(i+3)%xy.length] - xy[i+1] * xy[(i+2)%xy.length];
    }
    x *= 2 / xy.length; y *= 2 / xy.length;
    const layer = (h, k) => {
      const ring = [];
      for (let i = 0; i < xy.length; i += 2) ring.push([side * (x + (xy[i]-x)*k), y + (xy[i+1]-y)*k, h]);
      return area * side > 0 ? ring : ring.reverse();
    };
    const base = layer(z, 1), face = layer(z+depth, bevel);
    sweep(tint, depth > 0 ? [base, face] : [face, base]);
  };
  draw(band, plate);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = !material.isMeshBasicMaterial;
  return mesh;
}

// The offline art baker can tessellate these same sections at higher detail.
export function makeSuit(shell = shellMesh) {
  const g = new THREE.Group();
  const armor = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .37, metalness: .2 });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const white = 0xe6e9e8, joint = 0x1b2129, steel = 0x5b6672, vivid = 0xf0611c, glass = 0x06101e;
  // Painted plates rather than bare metal: between dark towers bare metal mirrors the towers and the pilot is lost from sight.
  // White with the orange of rescue crews, the two colours no glass tower has. Navy and silver sank into blue glass.
  const cyan = 0x62f5ff, bright = 0xdaffff, orange = 0xff8444;
  const sides = [-1, 1];
  // A continuous pressure suit under overlapping breast, waist and pelvic shells.
  g.add(shell(armor, (band, plate) => {
    band(joint, [[.80,.14,.105],[.94,.185,.13],[1.1,.137,.105],[1.42,.244,.135],[1.51,.17,.11],[1.61,.082,.08]]);
    band(white, [[.805,.125,.125],[.93,.193,.142],[.995,.174,.126]]);
    band(steel, [[.967,.195,.139],[1.007,.188,.142]]);
    plate(joint,.129,.022,[-.062,.95,.062,.95,.079,1.01,-.079,1.01]);
    for (let i=0; i<3; i++) {
      const y=1.013+i*.074, w=.139+i*.016;
      band(i === 2 ? steel : white, [[y,w,.13],[y+.058,w+.025,.154],[y+.074,w+.015,.14]]);
    }
    band(white, [[1.205,.188,.14],[1.359,.265,.18],[1.457,.27,.147],[1.531,.148,.127]]);
    band(steel, [[1.51,.124,.122],[1.55,.146,.141],[1.57,.117,.123]]);
    // Faceted helmet with a smoked wraparound lens, chin guard and floating brow.
    band(white, [[1.566,.079,.09,.02],[1.622,.127,.136,.01],[1.753,.147,.149],[1.828,.114,.119,-.009],[1.858,.063,.079,-.01]],12);
    band(glass, [[1.632,.114,.143,.018],[1.733,.149,.163,.014],[1.76,.144,.154,.012]],12);
    band(steel, [[1.756,.151,.168,.009],[1.78,.14,.152,.006]],12);
    plate(steel,.129,.041,[-.066,1.654,.066,1.654,.032,1.579,-.032,1.579]);
    // Split dorsal fan housings. The long edges and vents face the chase camera.
    band(joint, [[1.05,.13,.088,-.143],[1.433,.22,.099,-.158],[1.507,.155,.079,-.14]]);
    for (const s of sides) {
      plate(vivid,.121,.071,[.009,1.424,.21,1.485,.24,1.396,.16,1.304,.041,1.277],s,.78);
      plate(white,.098,.086,[.02,1.463,.104,1.532,.215,1.489,.20,1.46,.018,1.401],s);
      plate(steel,.096,.051,[.067,1.648,.136,1.712,.111,1.609,.052,1.58],s);
      band(steel,[[1.64,.019,.039,0,s*.138],[1.745,.022,.056,0,s*.138]]);
      band(white, [[1.012,.081,.084,-.236,s*.119],[1.36,.13,.115,-.213,s*.139],[1.54,.102,.085,-.183,s*.163]]);
      plate(vivid,-.233,-.079,[.169,1.072,.242,1.352,.268,1.565,.19,1.532,.142,1.324],s,.8);
      plate(steel,-.256,-.084,[.045,1.212,.121,1.153,.175,1.487,.047,1.4],s);
      for (let j=0; j<3; j++) {
        const y=1.25+j*.047;
        plate(joint,-.339,-.007,[.067,y,.124,y+.033,.124,y+.055,.067,y+.022],s);
      }
      band(joint, [[.939,.085,.085,-.245,s*.122],[1.074,.091,.091,-.24,s*.122]]);
      band(steel, [[.96,.088,.088,-.245,s*.122],[.993,.081,.081,-.245,s*.122]]);
    }
  }));
  g.add(shell(glow,(band,plate)=>{
    band(cyan,[[1.696,.144,.108,.076],[1.714,.145,.11,.076]],12);
    for (const s of sides) {
      plate(bright,.177,.009,[0,1.696,.066,1.702,.066,1.718,0,1.717],s);
      plate(cyan,.19,.008,[.026,1.389,.185,1.437,.167,1.413,.033,1.369],s);
      plate(cyan,-.258,-.037,[.015,1.159,.031,1.187,.031,1.417,.015,1.43],s);
      plate(orange,-.315,-.008,[.193,1.365,.226,1.39,.222,1.355,.188,1.328],s);
      band(cyan,[[.938,.083,.083,-.245,s*.122],[.953,.088,.088,-.245,s*.122]]);
    }
  }));
  const flames = [];
  const plume = new THREE.MeshBasicMaterial({ vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending });
  const jet = shell(plume, band => band(bright,[[-1,.002,.002],[-.27,.048,.048],[-.07,.081,.081],[0,.06,.06]]));
  // A colour-only fade leaves black spikes over the transparent sky.
  const { position } = jet.geometry.attributes;
  const rgba = new Float32Array(position.count * 4);
  for(let i=0;i<position.count;i++) {
    const f=1+position.getY(i);
    rgba.set([f**6, .86*f*f, 1, f**3], 4*i);
  }
  jet.geometry.setAttribute('color', new THREE.Float32BufferAttribute(rgba,4));
  for(const s of sides) {
    const f = s < 0 ? jet : jet.clone();
    f.position.set(s*.122,.94,-.245); g.add(f); flames.push(f);
  }
  // Where the jet light sits. lendJetLight shines the scene's one point light there.
  const light = Object.assign(new THREE.Object3D(), { intensity: 0 });
  light.position.set(0,.72,-.26); g.add(light);

  function limb(s, arm) {
    const p = new THREE.Group();
    p.position.set(s * (arm ? .283 : .115), arm ? 1.435 : .893, 0);
    p.add(shell(armor, (band,plate)=>{
      if (arm) {
        band(joint,[[-.666,.048,.055,.065],[-.325,.071,.067],[0,.083,.096]]);
        band(steel,[[-.278,.071,.081],[-.113,.096,.093]]);
        band(white,[[-.15,.111,.126],[-.007,.12,.131],[.071,.091,.105]]);
        band(vivid,[[-.062,.137,.146],[.017,.132,.148],[.088,.071,.095]]);
        band(steel,[[-.558,.064,.07,.042],[-.405,.092,.09,.02],[-.343,.073,.082]]);
        plate(vivid,.077,.038,[-.06,-.375,.066,-.38,.039,-.534,-.04,-.515],s);
        band(joint,[[-.74,.041,.047,.081],[-.683,.056,.075,.074],[-.597,.051,.056,.05]]);
        band(steel,[[-.705,.021,.028,.109,-.045*s],[-.64,.027,.035,.11,-.041*s]],6);
        plate(steel,.135,.009,[-.035,-.65,.043,-.645,.042,-.692,-.034,-.689],s);
        plate(white,-.086,-.02,[-.057,-.392,.066,-.402,.046,-.507,-.039,-.507],s);
      } else {
        band(joint,[[-.809,.068,.076],[-.487,.085,.088],[-.183,.106,.119],[0,.102,.12]]);
        band(white,[[-.402,.084,.089],[-.13,.113,.123],[-.065,.095,.108]]);
        plate(steel,.077,.047,[-.075,-.17,.095,-.124,.074,-.323,-.045,-.381],s);
        band(steel,[[-.771,.079,.088],[-.557,.103,.121,-.01],[-.485,.084,.091]]);
        plate(white,-.078,-.045,[-.079,-.148,.09,-.151,.064,-.353,-.063,-.304],s);
        plate(joint,-.095,-.035,[-.064,-.529,.068,-.541,.036,-.679,-.026,-.703],s);
        plate(vivid,.072,.062,[-.082,-.407,.071,-.39,.083,-.48,.007,-.534,-.08,-.485],s);
        plate(white,.074,.046,[-.078,-.52,.069,-.549,.043,-.734,-.049,-.721],s);
        band(joint,[[-.893,.096,.154,.052],[-.859,.098,.155,.052],[-.786,.079,.096,.009]]);
        band(white,[[-.852,.099,.156,.054],[-.81,.093,.14,.052],[-.766,.078,.092,.014]]);
      }
    }));
    p.add(shell(glow, (band, plate) => {
      const [y,w,d,z] = arm ? [-.58,.061,.067,.049] : [-.755,.083,.095,0];
      if (!arm) plate(orange,-.125,-.005,[-.04,-.219,.03,-.245,.03,-.262,-.04,-.235],s);
      band(cyan,[[y,w,d,z],[y+.015,w,d,z]]);
    }));
    g.add(p); return p;
  }
  const la=limb(-1,true), ra=limb(1,true), ll=limb(-1,false), rl=limb(1,false);
  g.userData = { la, ra, ll, rl, flames, light, suit: true };
  setThrust(g, 0);
  return g;
}

// 0 = 꺼짐, 1 = 최대. 날 때 등 불꽃 길이,빛
export function setThrust(g, k, t = 0) {
  const u = g?.userData;
  if (!u?.flames) return;
  const k0 = Number.isFinite(k) ? Math.max(0, Math.min(1, k)) : 0;
  const t0 = Number.isFinite(t) ? t : 0;
  for (let i = 0; i < u.flames.length; i++) {
    const f = u.flames[i];
    f.visible = k0 > 0.02;
    const L = (0.25 + k0 * 1.3) * (0.9 + 0.1 * Math.sin(t0 * 40 + f.position.x * 50));
    f.scale.set(0.71 + k0 * 0.29, L, 0.71 + k0 * 0.29);
  }
  if (u.light) u.light.intensity = k0 * 1.5;
}

// One more point light in the scene makes Three build every lit shader again: about 100 at once, a long freeze at each first take-off.
// The scene always holds one for the palace halls (hall.js), and nobody is inside a hall while flying. Call right before drawing.
export function lendJetLight(g, lamp) {
  const l = g?.userData?.light, on = !!l && l.intensity > 0 && g.visible && !!g.parent;
  if (on) {
    l.updateWorldMatrix(true, false);
    lamp.position.setFromMatrixPosition(l.matrixWorld);
    lamp.color.set(0xa6e6ff); lamp.distance = 6; lamp.intensity = l.intensity;
  } else if (lamp.userData.jet) lamp.intensity = 0;
  lamp.userData.jet = on;
}

export function disposeSuit(g) {
  if (!g) return;
  const geos = new Set(), mats = new Set();
  g.traverse(o => {
    if (o.geometry) geos.add(o.geometry);
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m && mats.add(m));
  });
  geos.forEach(x => x.dispose?.());
  mats.forEach(m => { m.map?.dispose?.(); m.dispose?.(); });
  g.parent?.remove(g);
}
