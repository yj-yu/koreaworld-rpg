import * as THREE from './three-ns.js';

const civic = /시청|구청|군청|도청|청사|법원|국회|도서관|박물관|미술관|소방서|경찰서|주민센터|보건소|연구원|국립|대학교|우체국|병원|검찰청|공사$/;
const apartments = /아파트|래미안|푸르지오|힐스테이트|자이$|롯데캐슬|잠실엘스|리센츠|트리지움|타워팰리스|드림타운|아이파크|e편한세상|아크로리버|헬리오시티/;

export function buildingLabels(rows) {
  const groups = new Map(), result = [];
  for (const [x, z, h, raw] of rows) {
    const name = raw?.trim().replace(/\s+\d+동$/, '');
    if (!name || !/[가-힣a-z]{2}/i.test(name) || /^(아파트|주상복합|오피스텔|아파트동)$/.test(name)) continue;
    let group = groups.get(name);
    if (!group) groups.set(name, group = []);
    let p = group.find(a => (a.x - x) ** 2 + (a.z - z) ** 2 < 500 ** 2);
    if (!p) {
      p = { name, x, z, h, r: 0, count: 0, kind: civic.test(name) ? 'civic' : apartments.test(name) ? 'apartment' : 'building' };
      group.push(p);
      result.push(p);
    }
    p.count++;
    p.r = Math.max(p.r, Math.hypot(x - p.x, z - p.z));
    p.x += (x - p.x) / p.count;
    p.z += (z - p.z) / p.count;
    p.h = Math.max(h, p.h);
  }
  return result.filter(p => p.kind === 'civic' || p.count >= 3 || p.h >= 100);
}

const canvasHeight = 72, anchor = 66;

// Keep GPU usage bounded independently of the number of buildings in the manifest.
export function createPlaceLabels(places, heightAt, buildings, heroes, toXZ, regional, scene, add) {
  const points = buildingLabels(buildings);
  for (const p of heroes) {
    if (p.annex) continue;
    const [x, z] = toXZ(p.lat, p.lon);
    points.push({ x, z, h: p.h, name: p.name, kind: civic.test(p.name) ? 'civic' : 'landmark' });
  }
  function addPlace({ name, kind, x, z, ele }) {
    if (kind === 'station') name = name.replace(/역$/, '') + '역';
    else if (kind === 'peak') { if (ele) name += ' ' + Math.round(ele) + 'm'; }
    else if (kind === 'gu' || kind === 'place') kind = 'area';
    else kind = civic.test(name) ? 'civic' : 'landmark';
    points.push({ name, kind, x, z });
  }
  places.forEach(addPlace);
  const labels = [], atlasTextures = [];
  for (let j = 0; j < Math.min(4, points.length); j++) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = canvasHeight * 2;
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    map.minFilter = THREE.LinearFilter;
    map.generateMipmaps = false;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map, sizeAttenuation: false, fog: false, depthTest: false, depthWrite: false, toneMapped: false,
    }));
    s.center.set(.5, 1 - anchor / canvasHeight);
    s.name = 'place-label'; // Screen overlay, excluded from the street reflection.
    s.renderOrder = 500;
    s.visible = false;
    s.raycast = () => {};
    add(s);
    labels.push(s);
    atlasTextures.push(map);
  }
  // Prepare sprites for the shader warmup, but defer layout and painting until
  // the HUD is visible. Stations can still arrive while the module loads.
  let layout, pending, retryAt = 0;
  function ready() {
    return pending ??= import(/* @vite-ignore */ new URL('app-ext/place-label-layout.js', document.baseURI).href)
      .then(m => { layout = m.createLayout(labels, points, heightAt, regional, addPlace, scene, new THREE.Vector3(), canvasHeight, anchor); })
      .catch(error => {
        pending = null;
        retryAt = Date.now() + 10000;
        console.warn('Place label layout unavailable', error);
      });
  }
  function update(cam, cap, fly) {
    if (layout) return layout(cam, cap, fly);
    if (!pending && Date.now() >= retryAt) ready();
    return 0;
  }
  Object.defineProperties(labels, { ready: { value: ready }, update: { value: update }, addPlace: { value: addPlace } });
  return { labels, atlasTextures };
}
