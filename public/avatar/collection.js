// Complete looks use the same rig, head and wardrobe slots as individual edits.
// Keep the manifest presets intact for saved profiles and old share codes.
function look(label, body, hair, top, legs, feet, palette, acc = {}, trim = '') {
  const [a,b,c,d] = palette.split(' ').map(rgb => '#' + rgb);
  const part = (name, slot) => body + '-' + name + '-' + slot;
  return { label, body, head: part('suit', 'head'), hair, top: part(top, 'top'), legs: part(legs, 'legs'), feet: part(feet, 'feet'),
    colors: { top: a, bottom: b, shoes: c, hair: d }, acc, trim, face: 1, brow: 1, mouth: 1, cheek: 0 };
}
export const collection = [
  look(['연희 캠퍼스','Varsity'], 'm', 'm-volume', 'casualhoodie', 'casual2', 'casualhoodie', '234a42 283447 f4eddb 291f21', {}, 'varsity'),
  look(['한남 갤러리','Gallery'], 'f', 'f-layer', 'suit', 'casual', 'suit', 'dfcfb5 2d292b 33272b 39211b', { ear: ['hoops','#d6af66'], back:['cross','#5d352b'] }),
  look(['서촌 산책','Breton'], 'm', 'm-crop', 'casual2', 'worker', 'casual2', 'eee5d4 676f5d e7e1d3 292326', { back:['cross','#292e35'] }, 'stripe'),
  look(['잠실 피크닉','Picnic'], 'f', 'f-curl', 'casual', 'formal', 'casual', 'f1eadb 813946 fff3e1 522e24', { hat:['beret','#7e303d'] }, 'stripe'),
  look(['을지로 퇴근길','After hours'], 'm', null, 'suit', 'suit', 'suit', '3a455a 303748 261b1b 211b1c', { glasses:['round','#51392a'] }),
  look(['합정 라이브','Live set'], 'f', 'f-soldier-head', 'punk', 'punk', 'punk', '7f283b 282530 251e24 1f1d26', { ear:['hoops','#d8d5e2'] }),
  look(['성수 작업실','Studio'], 'm', 'm-wolf', 'adventurer', 'casual2', 'worker', '8d684d 283e50 3f302b 332725', { back:['backpack','#342e30'] }),
  look(['북촌 약속','Tea date'], 'f', 'f-lowpony', 'formal', 'formal', 'formal', '355953 355953 4d3123 342229', { ear:['studs','#f7d798'], back:['cross','#956039'] }),
  look(['망원 자전거','Bike ride'], 'm', 'm-crop', 'casualhoodie', 'casualhoodie', 'casualhoodie', 'ac493b 343a48 e9dcc9 2f2420', { ear:['phones','#f0e6cf'] }, 'track'),
  look(['뚝섬 러닝','Riverside'], 'f', 'f-adventurer-head', 'casual', 'casual', 'casual', '447ba0 273346 e5edf3 33282a', { ear:['phones','#cdd9e4'] }, 'track'),
];

export function trimFor(top, trim) {
  if (trim === 'puffer') return top?.includes('-suit-') ? '' : trim; // 겨울 패딩 누빔 (look.js dress). 정장 윗옷 꼴에는 누비지 않는다
  if (top === 'm-worker-top' && (trim === 'work' || trim === 'check')) return trim;
  if ((trim === 'pin' || trim === 'check') && (top === 'f-suit-top' || top === 'm-suit-top')) return trim;
  if (top === 'm-casualhoodie-top' && trim === 'varsity') return trim;
  if ((trim === 'stripe' || trim === 'track' || trim === 'argyle') && ['m-casualhoodie-top','m-casual2-top','f-casual-top'].includes(top)) return trim;
  return '';
}

// The quantized GLBs store the garment in normalized bind coordinates.
// Stitch before skinning so cuffs and ribbing move with the arms. No extra mesh.
// 패딩 누빔 (조각 셰이더 토막: x = abs(vCloth.x), y = vCloth.y, diffuseColor를 읽고 ivory, ink를 낸다). 묶어 그리는 옷(outfit-batch.js)도 같은 토막을 쓴다
export const PUFFER = `
    // 가로 누빔: 몸통은 위아래로, 소매는 팔 길이를 따라 칸을 나눈다. 솔기는 어둡게, 칸 가운데는 조금 밝게 (부푼 칸의 그늘과 윤기).
    // 밝은 옷은 솔기 그늘이 옅고, 검은 옷은 그늘이 안 보이므로 칸의 윤기를 더한다. 멀어져 칸이 화소보다 작아지면 사라진다
    float q=mix(y,x,step(.163,x))*13.;
    float aa=clamp(fwidth(q),.01,.5);
    float cell=abs(fract(q)-.5)*2.;
    float fadeq=1.-smoothstep(.2,.5,aa);
    float lum=dot(diffuseColor.rgb,vec3(.21,.72,.07));
    float ivory=(1.-smoothstep(.0,.1+aa,1.-cell))*mix(.5,.26,smoothstep(.05,.4,lum))*fadeq;
    diffuseColor.rgb+=(.05*lum+.012)*(1.-cell*cell)*fadeq;
    vec3 ink=diffuseColor.rgb*.25;`;
export function tailor(material, trim) {
  const panel = trim === 'varsity' ? `
    float band=abs(y+.294);
    float edge=abs(x-.646);
    float ivory=max(step(.165,x)*step(x,.633),max(step(band,.009),step(edge,.008)));
    float front=step(.035,vCloth.z);
    float seam=step(x,.006)*front;
    float stud=step(length(vec2(x-.012,mod(y+.24,.088)-.044)),.006)*front;
    vec2 crest=vec2(vCloth.x-.082,y-.052);
    float badge=step(abs(crest.x)+abs(crest.y)*.74,.031)*front;
    ivory=max(ivory,max(seam,max(stud,badge)));
    vec3 ink=mix(vec3(.94,.86,.68),vec3(.8,.31,.08),step(abs(crest.x)+abs(crest.y)*.74,.019)*front);`
    : trim === 'pin' || trim === 'check' ? `
    // Warp along the sleeve instead of drawing rings down the arm.
    vec2 st = mix(vCloth.xy,vCloth.yx,step(.163,x)) * ${trim === 'pin' ? '26.' : '12.'};
    vec2 aa=clamp(fwidth(st),vec2(.012),vec2(.5));
    vec2 grid=(1.-smoothstep(vec2(.025),vec2(.052)+aa,abs(fract(st+.5)-.5)))*(1.-smoothstep(vec2(.13),vec2(.47),aa));
    float light=step(.37,dot(diffuseColor.rgb,vec3(.21,.72,.07)));
    float ivory=${trim === 'pin' ? '.24*grid.x' : '.23*max(grid.x,grid.y)+.14*grid.x*grid.y'};
    vec3 ink=mix(vec3(.68,.71,.74),vec3(.06,.08,.11),light);`
    : trim === 'argyle' ? `
    vec2 st=vec2(vCloth.x*10.,(y-.018)*6.7);
    vec2 uv=abs(fract(st)-.5);
    float d=uv.x+uv.y;
    float aa=clamp(fwidth(d),.015,.28);
    float knit=1.-smoothstep(.43-aa,.43+aa,d);
    float thread=1.-smoothstep(.01,.024+aa,abs(d-.56));
    float ivory=(.84*knit+.72*thread)*step(abs(st.y),1.0)*(1.-smoothstep(.15,.28,aa));
    vec3 ink=mix(vec3(.04,.086,.125),vec3(.94,.87,.73),max(step(0.,st.y),thread));`
    : trim === 'puffer' ? PUFFER
    : trim === 'stripe' ? `
    float ivory=step(abs(fract(y*17.)-.5),.14)*step(y,.126);
    vec3 ink=vec3(.021,.042,.083);`
    : `
    float ivory=max(step(abs(y-.036),.018),step(abs(y+.001),.005));
    vec3 ink=vec3(.96,.88,.76);`;
  material.customProgramCacheKey = () => 'koop-knit-' + trim;
  material.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vCloth;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth=position;');
    sh.fragmentShader = 'varying vec3 vCloth;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    {
      float x=abs(vCloth.x),y=vCloth.y;
      ${panel}
      float fill=totalEmissiveRadiance.r/max(diffuseColor.r,.001);
      diffuseColor.rgb=mix(diffuseColor.rgb,ink,ivory);
      totalEmissiveRadiance=mix(totalEmissiveRadiance,ink*fill,ivory);
    }`);
  };
}

// The server allows a single 16-character appearance field. "w" identifies a
// collection outfit plus an independently edited face. The first ten looks,
// hair IDs, skin palette and field ranges are wire IDs, independent of UI order.
// Unsupported combinations use the original "v" format.
const wireHair = [null, 'm-casualhoodie-head', 'm-casual2-head', 'm-suit-head', 'm-beach-head',
  'm-adventurer-head', 'f-casual-head', 'f-suit-head', 'f-adventurer-head', 'f-soldier-head',
  'f-scifi-head', 'm-crop', 'm-volume', 'm-wolf', 'f-lowpony', 'f-curl', 'f-layer'];
const skinTones = [null, '#f6d7bd', '#f1c9a5', '#e0b48d', '#cead87', '#b98d66', '#9c7150', '#7a5238',
  '#5b3a28', '#e7c1a8', '#e1b8a0', '#daaf98', '#ddb29a', '#d6a993'];
const fields = [
  ['face', 22], ['brow', 6], ['mouth', 10], ['cheek', 5], ['fs', 5], ['ns', 3], ['bd', 5],
  ['bw', 5, 2], ['ht', 5, 2], ['hs', 5, 2], ['eyeSize', 5, 2], ['eyeGap', 5, 2], ['eyeTilt', 5, 2], ['irisSize', 5, 2],
];
export { fields as appearanceFields };
function matchesLook(p, look) {
  return p.body === look.body && p.head === look.head && p.top === look.top && p.legs === look.legs &&
    p.feet === look.feet && (p.trim || '') === look.trim &&
    Object.keys(look.colors).every(k => p.colors[k] === look.colors[k]) &&
    Object.keys(p.acc).length === Object.keys(look.acc).length &&
    Object.keys(look.acc).every(k => look.acc[k].every((v, i) => p.acc[k]?.[i] === v));
}

// Mixed radix keeps all four five-step adjustments and every bit of iris RGB.
export function collectionToken(p, quantize) {
  const id = collection.findIndex(look => matchesLook(p, look)), hair = wireHair.indexOf(p.hair);
  if (id < 0 || id >= 10 || hair < 0) return '';
  let value = BigInt(id * 17 + hair);
  for (const [key, range, offset = 0] of fields) {
    const n = p[key] + offset;
    if (!Number.isInteger(n) || n < 0 || n >= range) return '';
    value = value * BigInt(range) + BigInt(n);
  }
  const tone = skinTones.indexOf(p.colors.skin || null);
  const skin = tone < 0 ? 14 + parseInt(quantize(p.colors.skin), 36) : tone;
  const iris = p.irisColor ? parseInt(p.irisColor.slice(1), 16) + 1 : 0;
  value = (value * 1214n + BigInt(skin)) * 16777217n + BigInt(iris);
  return 'w' + value.toString(36).padStart(15, '0');
}

export function readCollectionToken(t, expand) {
  if (!/^w[0-9a-z]{15}$/.test(t)) return null;
  let value = 0n;
  for (const c of t.slice(1)) value = value * 36n + BigInt(parseInt(c, 36));
  const take = range => {
    const digit = Number(value % BigInt(range));
    value /= BigInt(range);
    return digit;
  };
  const iris = take(16777217), skin = take(1214);
  const p = { irisColor: iris ? '#' + (iris - 1).toString(16).padStart(6, '0') : null };
  for (let i = fields.length - 1; i >= 0; i--) {
    const [key, range, offset = 0] = fields[i];
    p[key] = take(range) - offset;
  }
  p.hair = wireHair[take(17)];
  if (value >= 10n) return null;
  const look = structuredClone(collection[Number(value)]);
  if (skin) look.colors.skin = skin < 14 ? skinTones[skin] : expand((skin - 14).toString(36).padStart(2, '0'));
  return { ...look, ...p };
}
