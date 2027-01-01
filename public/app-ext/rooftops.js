// 번들 밖 모듈(public/app-ext): src 의 같은 이름 파일(번들 안, 작음)이 자료(JSON) 받기 J 와 의존성을 넘겨 make 를 부르고 같은 이름으로 내보냄(게임은 URL, node 는 파일 경로로 불러옴)
// Push 7..12: 서울 옥상,입면,도로,보도,따릉이,공원,문주,빌라현관 통합 인스턴서
// Does (x, z) stand on a wall that the city itself gave a shop front? list: colliders of the tile. Such a wall has its own boards, awnings
//   and doors, so the loose awning set (board, striped awning, two planters) would cover the neighbour's sign (Gasan, 2026-12),
//   and so would a glass canopy on posts (Noryangjin, 2026-12).
//   The shop walls of a tile are laid out once (start, direction and length of each wall): a tile's list is made whole by the worker and
//   swapped whole, and every awning of the tile asks, so reading the keys of every building again for each of them held the frame.
const shopWalls = new WeakMap();
export function onShopWall(list, x, z) {
  if (!list) return false;
  let w = shopWalls.get(list);
  if (!w || w.n !== list.length) {
    w = [];
    for (const { pts: P, tops } of list) if (tops) for (const k of Object.keys(tops)) {
      const i = +k * 2, j = (i + 2) % P.length, dx = P[j] - P[i], dz = P[j + 1] - P[i + 1], L = Math.hypot(dx, dz);
      if (L > 0) w.push(P[i], P[i + 1], dx, dz, L);
    }
    w.n = list.length; shopWalls.set(list, w);
  }
  for (let i = 0; i < w.length; i += 5) {
    const dx = w[i + 2], dz = w[i + 3], L = w[i + 4], u = x - w[i], v = z - w[i + 1];
    if (Math.abs(u * dz - v * dx) / L < .8 && u * dx + v * dz > 0 && u * dx + v * dz < L * L) return true;
  }
  return false;
}
/** 수레 [x, z, yaw] 목록에서 (x, z)가 어느 수레의 것인지: 그 수레가 불을 끄는 차례(.25 ~ 1), 수레 밖이면 0 */
export function stallShare(stalls) {
  const near = new Map(), key = (i, j) => i * 100003 + j;
  // 3 m 안의 수레는 같은 3 m 칸이나 그 옆 칸에 있다. 정점마다 모든 수레를 물으면 명동에서 한 번에 46 ms 걸린다
  stalls.forEach(([x, z, yaw], i) => {
    const s = [x, z, Math.cos(yaw), Math.sin(yaw), .25 + .75 * ((Math.imul(i + 7, 2654435761) >>> 8) % 1000) / 1000];
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const k = key(Math.floor(x / 3) + a, Math.floor(z / 3) + b), list = near.get(k);
      if (list) list.push(s); else near.set(k, [s]);
    }
  });
  return (x, z, pad) => {
    for (const s of near.get(key(Math.floor(x / 3), Math.floor(z / 3))) || []) {
      const dx = x - s[0], dz = z - s[1];
      if (dx * dx + dz * dz > 9) continue;
      // fit-myeongdong-stalls.mjs rect: u = dx cos - dz sin (반 폭 1.1), v = dx sin + dz cos (반 깊이 .58)
      if (Math.abs(dx * s[2] - dz * s[3]) < 1.1 + pad && Math.abs(dx * s[3] + dz * s[2]) < .58 + pad) return s[4];
    }
    return 0;
  };
}
export default function make(__lib) {
const { THREE, tex, createLevelPage, attachLevels, assetUrl, pointInPoly, loadGlbGeometries, createGuideSigns, createRoofBillboards, createAptNumbers, createBridgeNames, createTowerNames, SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion, J } = __lib;
const { wearProp = m => m, soften = g => g, importExt } = __lib; // a page kept open over an update hands over neither
const { abs: Mabs, max: Mmax, min: Mmin, hypot: Mhypot, sin: Msin, cos: Mcos, atan2: Matan2 } = Math; // [BLDG-A36b,A39 atan2 추가] Math 별칭(같은 내장 함수,상수, 출력 동일, gzip 절감)

// 그늘막 펴는 달(KST): 서울시 폭염 대책 기간 5/15~9/30을 달 단위로 5~9월(추정)
const SHADE_MONTHS = [5, 9], shadeOn = m => m >= SHADE_MONTHS[0] && m <= SHADE_MONTHS[1];
const SHADE_WIND = 7, shadeWindy = W => W?.mode === 'storm' || !!(W?.liveOn || W?.climOn) && W.liveData?.windSpeedMs >= SHADE_WIND;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const d2 = (a, b, c, d) => (a - c) ** 2 + (b - d) ** 2;
const segD = (x, z, a, b, c, d) => {
  const dx = c - a, dz = d - b, L = dx * dx + dz * dz, t = L ? clamp(((x - a) * dx + (z - b) * dz) / L, 0, 1) : 0;
  return Mhypot(x - a - t * dx, z - b - t * dz);
};
const inRect = (P, cx, cz, ux, uz, hx, hz, edge) => {
  if (!pointInPoly(cx, cz, P)) return 0;
  for (let k = 0; k < 4; k++) {
    const a = k & 1 ? hx : -hx, b = k & 2 ? hz : -hz;
    if (!pointInPoly(cx + a * ux - b * uz, cz + a * uz + b * ux, P)) return 0;
  }
  if (edge) for (let n = P.length >> 1, i = 0, j = n - 1; i < n; j = i++)
    if (segD(cx, cz, P[j * 2], P[j * 2 + 1], P[i * 2], P[i * 2 + 1]) < hx + .4) return 0;
  return 1;
};

// Each set uses one opaque vertex-colour material and one page with every version of its props (prop-levels.js).
// Leave sign hosts and the folding shade on their own instancers. They have
// child meshes or independent visibility rules.
const ALONE = [7, 19, 21];
function detailPage(scene, material, meshes, from, end, cap, name, versions) {
  const entries = [];
  for (let i = from; i < end; i++) {
    const g = meshes[i]?.geometry;
    if (ALONE.includes(i) || !g?.index || !g.boundingSphere || g.groups.length || !['position', 'normal', 'color'].every(k => {
      const a = g.attributes[k];
      return a?.itemSize === 3 && a.array instanceof Float32Array && !a.normalized;
    })) continue;
    entries.push({ mesh: meshes[i], ...versions(i) });
  }
  if (entries.length < 2) return null;
  entries.sort((a, b) => a.mesh.geometry.attributes.position.count - b.mesh.geometry.attributes.position.count);
  // The original instancer remains the source of truth for interaction,
  // tunnel masking and overflow. Each camera only filters its instances.
  const page = createLevelPage({ THREE, scene, material, sources: entries, cap, name, share: true });
  return {
    sync() {
      page.sync();
      entries.forEach(({ mesh }, i) => { mesh.streetBatch = mesh.count > 0 && page.drawn(i) ? page.mesh : null; });
      page.show(true);
    },
    show: page.show,
    dispose() {
      for (const { mesh } of entries) mesh.streetBatch = null;
      page.dispose();
    },
  };
}

// The docked bike module sits next to this file's folder (public/traffic-ext). This body has no module URL of its own (Vite leaves public
// files alone, tests/app-ext-diet2): the page resolves it from the document, node tests from the repository root.
const dockedBikesUrl = () => globalThis.process?.versions?.node ? 'file://' + process.cwd().replace(/\\/g, '/') + '/public/traffic-ext/docked-bikes.js' : new URL('traffic-ext/docked-bikes.js', document.baseURI).href;

// Half width of the square stair head chunk-worker.js puts on the middle of a flat roof (footprint box over 250 m2): .22 of the shorter
// side, square to the map axes. Long slabs get theirs in other places, not counted here.
const core = b => (b.x1 - b.x0) * (b.z1 - b.z0) > 250 && b.pts.length >= 8 ? .11 * Mmin(b.x1 - b.x0, b.z1 - b.z0) : 0;

function createRooftopProps({ scene, manifest, heightAt, streamer, coll, isLowSpec, renderer }) {
  let detail, streets;
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = v => (v - lon) * kx, toZ = v => (lat - v) * kz;
  const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const zones = (manifest.zones || []).map(z => z.poly).filter(p => p?.length > 5);
  const streams = [], guide = createGuideSigns(() => meshes[7], toX, toZ), gInfo = [], roofBb = createRoofBillboards(() => meshes[19]), aptN = createAptNumbers(scene, heightAt), brN = createBridgeNames(scene), twN = createTowerNames(scene, heightAt), bInfo = [], sNames = [];

  let meta = { files: [], obstacles: {}, frag: '' }; // fac,swY,gr,shade,kit,offs는 빌드 모듈(scripts/lib/street-props-place.mjs)만 씀
  const uN = { value: 0 };
  // Stairwell windows of villa entrances (villa-stair-entry) share the cream colour of lamps. By day they are glass with the
  // flight of stairs behind it. At night about a third are lit, since stair lamps there run on motion sensors (estimate).
  // One digit as rounded strokes on a 5 x 9 cm field, distance in metres.
  const DIGIT = `
float plateBar(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
float plateDigit(vec2 p,float d){
float x=.021,y=.038,m=1.;
if(d==1.)return min(plateBar(p,vec2(.004,-y),vec2(.004,y)),plateBar(p,vec2(.004,y),vec2(-.012,y-.012)));
if(d==7.)return min(plateBar(p,vec2(-x,y),vec2(x,y)),plateBar(p,vec2(x,y),vec2(-.006,-y)));
if(d==4.)return min(plateBar(p,vec2(.009,-y),vec2(.009,y)),min(plateBar(p,vec2(.009,y),vec2(-x,-.012)),plateBar(p,vec2(-x,-.012),vec2(x,-.012))));
if(d!=2.&&d!=3.)m=min(m,plateBar(p,vec2(-x,0.),vec2(-x,y*.8)));
if(d==0.||d==2.||d==6.||d==8.)m=min(m,plateBar(p,vec2(-x,0.),vec2(-x,-y*.8)));
if(d!=5.&&d!=6.)m=min(m,plateBar(p,vec2(x,0.),vec2(x,y*.8)));
if(d!=2.)m=min(m,plateBar(p,vec2(x,0.),vec2(x,-y*.8)));
m=min(m,plateBar(p,vec2(-x*.7,y),vec2(x*.7,y)));m=min(m,plateBar(p,vec2(-x*.7,-y),vec2(x*.7,-y)));
if(d!=0.)m=min(m,plateBar(p,vec2(-x*.8,0.),vec2(x*.8,0.)));
return m;}`;
  const STAIR_GLASS = `
float stair=step(vStair.x,.5)*step(2.99,vLY)*step(vLY,5.2)*step(.86,vColor.r)*step(.68,vColor.g)*step(.26,vColor.b)*step(vColor.b,.48);
if(stair>.5){
float flight=abs(fract((vLP.y+vLP.x*(vLY<4.1?-.62:.62))/1.35)-.5); // the next flight climbs the other way
diffuseColor.rgb=mix(vec3(.045,.055,.06),vec3(.15,.145,.135),1.-smoothstep(.07,.085,flight))*(.8+.1*(vLY-3.));
roughnessFactor=.1;metalnessFactor=0.;
totalEmissiveRadiance*=max(.03,step(vStair.y,.34))*mix(.62,1.,smoothstep(.07,.085,flight))*mix(.5,1.08,fract((vLY-2.98)/1.3)/.66);
}
// Parts only the villa entrance has are told by the ratio of their colour (V in scripts/lib/shop-alley/fronts.mjs).
vec3 vq=vColor.rgb;vec2 vr=vq.gb/max(vq.r,.001);
float inPorch=step(abs(vLP.x),1.8)*step(vLY,5.7)*step(.1,vLP.z)*step(.004,vq.r);
#define VILLA(a,b) (inPorch*step(abs(vr.x-a),.003)*step(abs(vr.y-b),.004))
float door=VILLA(2.08,2.6)*step(vStair.x,.5),stone=VILLA(.95,.882),frame=VILLA(1.014,1.05),box=VILLA(1.01,1.04),lamp=VILLA(.8278,.4778);
float sensor=max(.14,step(fract(vStair.y*5.17),.6)); // at rest such a lamp stays on at a fraction
// Behind the glass door: a tiled hall, walls painted in two tones, a flight of stairs with a steel rail on the left and a flat's door at
// the end. The view ray is followed into that hall, so it shifts as one walks past. Lit together with the stairwell windows.
if(door>.5){
vec3 n=normalize(vNormal),u=normalize(viewMatrix[1].xyz),e=normalize(-vViewPosition),v=vec3(dot(cross(u,n),e),dot(u,e),max(.02,-dot(n,e)));
v.xy+=step(abs(v.xy),vec2(1e-4))*2e-4;
vec3 o=vec3(vLP.xy,0.);
vec2 far=(mix(vec2(-1.2,.12),vec2(.75,2.5),step(0.,v.xy))-o.xy)/v.xy;
float t=min(min(far.x,far.y),3.4/v.z),k=.62*v.z-v.y;
vec3 p=o+v*t,c=p.y<1.2?vec3(.27,.25,.19):vec3(.56,.54,.47);
if(far.y<=t){vec2 g=abs(fract(p.xz/.4)-.5);c=v.y<0.?mix(vec3(.33,.31,.28),vec3(.16),step(.485,max(g.x,g.y))):vec3(.6);}
else if(p.z>3.39&&p.x>-.05&&p.x<.65&&p.y<2.1)c=vec3(.13,.16,.17)*(p.x<.03&&abs(p.y-1.1)<.09?3.:1.);
float ts=(o.y+.562)/max(k,.001);vec3 q=o+v*ts;
if(k>.001&&ts<t&&q.x<-.25&&q.z>1.1){float r=fract((q.z-1.1)/.28);c=r<.42?vec3(.2,.19,.17):r<.56?vec3(.07):vec3(.42,.4,.36);p=q;t=ts;}
float tc=(-.25-o.x)/v.x;q=o+v*tc;float rise=q.y-.12-(q.z-1.1)*.62;
if(v.x<0.&&tc>0.&&tc<t&&q.z>1.02){
if(rise<0.){c=vec3(.5,.48,.42);p=q;}
else if(abs(rise-.82)<.024||rise<.82&&abs(fract((q.z-1.1)/.56)-.5)<.025){c=vec3(.36,.37,.38);p=q;}}
vec3 l=p-vec3(-.1,2.3,1.3);
diffuseColor.rgb=vec3(.006,.008,.008)+c*(.02+.3*exp(-.8*p.z));
roughnessFactor=.1;metalnessFactor=0.;
totalEmissiveRadiance+=c*vec3(1.35,1.08,.68)*(.22+.95/(.7+dot(l,l)))*max(.05,step(vStair.y,.34))*uN;
}
// Stone, door frame and mailboxes are ordered building by building: pale, pink, dark or buff stone, silver, bronze, charcoal or white
// aluminium, steel, charcoal or ivory boxes (shares are estimates).
if(stone>.5){float f=fract(vStair.y*13.7),g=hyH(vLP*vec3(110.)+7.);
diffuseColor.rgb*=(f<.4?vec3(1.):f<.6?vec3(1.,.83,.74):f<.8?vec3(.4,.42,.45):vec3(1.02,.88,.64))*(1.+(g-.5)*.4*(1.-smoothstep(3.,9.,length(vViewPosition))));}
if(frame>.5){float f=fract(vStair.y*23.3);diffuseColor.rgb*=f<.4?vec3(1.):f<.65?vec3(.3,.215,.15):f<.85?vec3(.11,.115,.12):vec3(1.45);}
if(box>.5){float f=fract(vStair.y*31.9);diffuseColor.rgb*=f<.6?vec3(1.):f<.8?vec3(.17):vec3(1.35,1.2,.95);}
// The lamp under the canopy has a motion sensor: at any time some are on (estimate), and then it lights the door, the wall and the steps.
if(lamp>.5){totalEmissiveRadiance*=0.;totalEmissiveRadiance+=vec3(1.6,1.32,.82)*sensor*uN;diffuseColor.rgb=vec3(.6,.59,.55);}
else if(max(stone,max(frame,box))>.5&&vLY<2.37){vec3 l=vec3(-.25,2.34,.7)-vLP;float d2=dot(l,l);
totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.5,1.2,.74)*max(0.,dot(normalize(vWearN),l)/sqrt(d2)+.08)/(.35+d2)*sensor*uN;}
// Number plate: a strip of road name too small to read and a made-up building number of one or two digits, no real address.
if(inPorch>.5&&normalize(vWearN).z>.5&&abs(vLP.x+1.37)<.16&&vLP.z>.4&&vLY>1.77&&vLY<2.06&&vq.b>.15&&vq.r<.02){
float no=1.+floor(fract(vStair.y*41.3)*98.),two=step(9.5,no),aa=.0015+length(vViewPosition)*.0007;
vec2 p=vec2(vLP.x+1.37,vLY-1.845);
float left=two*step(p.x,0.),dg=mod(floor(no/(left>.5?10.:1.)),10.);
p.x-=two*(left>.5?-.037:.037);
float ink=1.-smoothstep(.0068-aa,.0068+aa,plateDigit(p,dg));
vec2 w=vec2((vLP.x+1.37)/.024,(vLY-1.945)/.026);
ink=max(ink,.6*step(abs(vLP.x+1.37),.1)*step(abs(w.y),.5)*step(.12,fract(w.x))*step(.38,hyH(vec3(floor(w.x*4.),floor(w.y*4.),vStair.z))));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72),ink);
}
`;
  // Brick of the villa entrances (scripts/lib/shop-alley/fronts.mjs villa: every brick face keeps the colour ratio 1 : .4 : .244). Running
  // bond with uneven bricks, and one of four common finishes per building by its position: red, brown, buff or grey (shares are estimates).
  const STAIR_BRICK = `
{vec3 q=vColor.rgb;float r=max(q.r,.001);
if(vLY>2.44&&abs(q.g/r-.4)<.006&&abs(q.b/r-.2444)<.006){
float f=fract(vStair.y*7.31),w=(vLY-2.62)/.075,row=floor(w),u=(vLP.x+vLP.z)/.205+.5*mod(row,2.);
vec3 b=f<.45?vec3(1.):f<.65?vec3(.52,.68,.78):f<.85?vec3(1.62,3.2,3.7):vec3(.95,2.2,3.3);
diffuseColor.rgb*=b;
vec2 e=vec2(fract(u),fract(w)),k=fwidth(vec2(u,w));
float n=fract(sin(dot(vec2(floor(u),row),vec2(12.9898,78.233)))*43758.5453),near=1.-smoothstep(.25,.7,k.y);
diffuseColor.rgb*=mix(1.,.8+.36*n,near);
float j=max(1.-smoothstep(.022,.022+k.x,abs(e.x-.5)),1.-smoothstep(.06,.06+k.y,min(e.y,1.-e.y)));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.225,.18,.15),j*near*.6);
}}
`, STAIR_WEAR = { where: '1.-stair-door' };
  // Goods in the windows and the doorway of a convenience store (seoul-convenience-front, scripts/lib/shop-alley/fronts.mjs conv: the
  // planes z .2, .24, .25 and, in the doorway, .066 to .069). They hang in front of a lit panel, so without light of their own they were
  // black shapes at night. The ceiling lamps of the shop light them, and the panel fades toward the foot of each shelf (estimates).
  // Front faces of this model have a normal of length .25 (CLEAN below), which tells them from other props with faces in these planes.
  const GOODS = `
{vec3 q=vColor.rgb;float z=vLP.z,x=abs(vLP.x),front=step(abs(vStair.x-.75),.002),f=fract((vLY-.435)/.46),
win=step(.97,x)*step(x,2.55)*step(.36,vLY)*step(vLY,2.62)*front,
item=win*step(.45,vLY)*step(vLY,2.2)*max(step(abs(z-.2),.0015),max(step(abs(z-.241),.0025),step(abs(z-.251),.0025))),
hall=step(x,.84)*step(.1,vLY)*step(vLY,1.96)*front*max(step(abs(z-.066),.0005),step(abs(z-.069),.0005));
if(max(item,hall)>.5)totalEmissiveRadiance+=(1.-.4*hall)*q*vec3(1.5,1.44,1.32)*mix(.8,1.,f)*uN;
if(win*step(abs(z-.19),.0015)>.5&&q.r>.86&&q.b<.7)totalEmissiveRadiance*=mix(.42,.85,f);}
`;
  // Printed sheet of the rooftop billboards (seoul-rooftop-sign, face colour SHEET in scripts/lib/roof-props/models.mjs). Each board has one of
  // four generic layouts and one of six inks by a whole number from its position, the same number props-ext/sign-extras.js uses to place the
  // name: band below, emblem panel at the left, large discs, dusk hills. Vinyl seams, faded top, dust runs and the light of the five
  // lamps at night on top. Artwork, colours and dirt are estimates; none of it copies a real advertisement.
  // Church crosses (church-cross, scripts/lib/roof-props/models.mjs): the tubes stay red. At the strength of the other lamps the red
  // clipped to pale orange after dark. The metal between them takes up their glow, so that the cross also reads red from far away.
  const CROSS = `
if(vLY>3.&&vLY<9.3&&abs(vLP.x)<1.42&&abs(vLP.z)<.24&&min(abs(vLP.x),abs(vLP.y-7.2))<.245){
if(c.r-max(c.g,c.b)>.6)totalEmissiveRadiance=vec3(1.5,.02,.015)*(.35+.85*uN);
else if(abs(c.r-.624)<.01&&abs(c.b-.651)<.01){float d=abs(max(.24-abs(vLP.x),.24-abs(vLP.y-7.2))-.075);totalEmissiveRadiance+=vec3(.75,.012,.008)*(.3+.7*exp(-d*d/.003))*uN;}
}`;
  const BOARD = `
if(vLP.z>.45&&all(lessThan(abs(vColor.rgb-vec3(.012,.06,.13)),vec3(.004)))){
float id=floor(vStair.z+.5),lay=mod(id,4.),ink=mod(floor(id/4.),6.);
vec2 q=vec2(vLP.x,vLP.y-1.79);float px=max(fwidth(q.x),fwidth(q.y));
vec3 c=ink<.5?vec3(.014,.05,.15):ink<1.5?vec3(.30,.022,.022):ink<2.5?vec3(.012,.115,.062):ink<3.5?vec3(.03,.034,.04):ink<4.5?vec3(.015,.13,.33):vec3(.2,.055,.015);
vec3 a=ink<.5?vec3(.75,.34,.03):ink<1.5?vec3(.78,.6,.2):ink<2.5?vec3(.5,.6,.12):ink<3.5?vec3(.62,.05,.03):ink<4.5?vec3(.75,.62,.08):vec3(.75,.42,.1);
vec3 paper=vec3(.68,.66,.6);
#define BE(d) smoothstep(px,-px,d)
if(lay<.5){c*=.82+.12*q.y;c=mix(c,a,BE(q.y-.78));c=mix(c,paper,BE(q.y-.66));c=mix(c,a*.8,BE(abs(q.y-.33)-.1)*BE(abs(q.x+3.2)-.9));c=mix(c,vec3(.12),BE(abs(q.y-.33)-.05)*BE(abs(q.x-2.6)-1.5));}
else if(lay<1.5){c*=.9+.05*q.y;float e=BE(q.x+1.75);vec2 o=q-vec2(-3.17,1.95);vec3 k=paper;
k=mix(k,o.y>0.?a:c,BE(length(o)-.92));k=mix(k,paper,BE(abs(o.y)-.05));k=mix(k,paper,BE(abs(o.y+.36)-.035-.05*step(o.y,-.36)));k=mix(k,paper,BE(abs(o.y+.64)-.07));k=mix(k,c,BE(abs(q.y-.6)-.045)*BE(abs(o.x)-.92));c=mix(c,k,e);c=mix(c,a,BE(abs(q.x+1.75)-.06));}
else if(lay<2.5){c*=.72+.05*q.x+.08*q.y;c=mix(c,c*1.7+.02,.55*BE(length(q-vec2(3.6,.2))-2.3));c=mix(c,c*1.5+.02,.5*BE(length(q-vec2(2.1,4.1))-1.7));c=mix(c,a,.9*BE(length(q-vec2(4.1,-.3))-1.15));c=mix(c,paper,BE(abs(q.y-.62)-.03)*BE(abs(q.x+1.2)-2.6));}
else{float t=clamp(q.y/3.76,0.,1.);c=mix(vec3(.62,.3,.12),mix(vec3(.12,.16,.27),vec3(.018,.05,.14),smoothstep(.35,1.,t)),smoothstep(.08,.5,t));
c+=vec3(.5,.28,.1)*exp(-3.2*length(q-vec2(2.7,1.)));float h1=1.05+.32*sin(q.x*.9+id)+.12*sin(q.x*2.3+1.),h2=.55+.26*sin(q.x*.63+2.+id)+.07*sin(q.x*3.1);
c=mix(c,vec3(.05,.075,.1),BE(q.y-h1));c=mix(c,vec3(.012,.03,.028),BE(q.y-h2));}
float fade=.5+.5*sin(id*2.4);
c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*1.1+.018,.1+.16*fade+.05*q.y/3.76);
float seam=abs(fract((q.x+4.58)/1.526+.5)-.5)*1.526;c*=1.-.22*smoothstep(.012+px,.012,seam)*step(.1,4.5-abs(q.x));
float run=hyH(vec3(q.x*9.,id,1.))*.6+hyH(vec3(q.x*31.,id,2.))*.4;
c*=1.-.24*smoothstep(.45,1.,run)*smoothstep(.8,3.76,q.y)*(1.-smoothstep(.015,.07,px));
c=mix(c,vec3(.12,.11,.095),.32*smoothstep(.35,0.,q.y));
c*=.72+.28*smoothstep(0.,.16,min(min(4.58-abs(q.x),3.76-q.y),q.y+.08));
diffuseColor.rgb=c;roughnessFactor=.62;metalnessFactor=0.;
float lx=q.x-clamp(floor(q.x/1.9+.5),-2.,2.)*1.9;
totalEmissiveRadiance=c*(.5+1.5*exp(-lx*lx/(.12+.3*q.y))*exp(-.55*q.y)+.35*exp(-.3*q.y))*uN*1.35;
}
// Fibreglass of the cooling towers (roof-hvac-tower body): ivory, grey green or pale blue by tower, chalky scale and algae runs under the inlet and the shoulder.
if(all(lessThan(abs(vColor.rgb-vec3(.4851,.5149,.4910)),vec3(.004)))){
float f=fract(vStair.y*5.3);vec3 c=f<.45?vec3(.56,.53,.43):f<.75?vec3(.36,.43,.37):vec3(.36,.45,.5);
float t=atan(vLP.z-1.95*sign(vLP.z),vLP.x-3.25),r1=hyH(vec3(t*13.,sign(vLP.z)*3.,vStair.y*50.)),r2=hyH(vec3(t*29.,sign(vLP.z)*3.,vStair.y*90.));
float lo=smoothstep(.62,.75,vLY)*(1.-smoothstep(.95,1.15,vLY)),hi=smoothstep(1.7,2.9,vLY)*(1.-smoothstep(3.,3.4,vLY)),nr=1.-smoothstep(.03,.12,fwidth(vLY));
c=mix(c,vec3(.6,.59,.55),.5*lo*step(.45,r1)*nr);c=mix(c,c*vec3(.42,.47,.36),(.55*hi*r1*r2+.35*lo*step(.7,r2))*nr);
c*=.9+.12*smoothstep(1.2,3.5,vLY);
diffuseColor.rgb=c;roughnessFactor=.42;metalnessFactor=0.;
}
`;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .85 });
  const weather = mat.onBeforeCompile = sh => {
    sh.uniforms.uN = uN;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLY;varying vec3 vLP;varying vec3 vStair;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vLY=position.y;vLP=position;vStair=vec3(1.-normal.z,0.,0.);
#if defined(USE_BATCHING)||defined(USE_INSTANCING)
{
#ifdef USE_BATCHING
mat3 gd=mat3(batchingMatrix);
#else
mat3 gd=mat3(instanceMatrix);
#endif
if(abs(length(gd[1])-.9965)<2e-4&&abs(length(gd[2])-.9935)<2e-4&&position.z>.32&&position.y<1.&&abs(position.x)>1.1)transformed=vec3(1.7*sign(position.x),.3,-.3);}
#endif
#ifdef USE_BATCHING
vStair.y=fract(sin(dot(floor(batchingMatrix[3].xz*4.),vec2(12.9898,78.233)))*43758.5453);
vStair.z=mod(floor(batchingMatrix[3].x)+3.*floor(batchingMatrix[3].z),24.);
#elif defined(USE_INSTANCING)
vStair.y=fract(sin(dot(floor(instanceMatrix[3].xz*4.),vec2(12.9898,78.233)))*43758.5453);
vStair.z=mod(floor(instanceMatrix[3].x)+3.*floor(instanceMatrix[3].z),24.);
#endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uN;varying float vLY;varying vec3 vLP;varying vec3 vStair;float hyH(vec3 p){return fract(sin(dot(floor(p),vec3(12.9898,78.233,37.719)))*43758.5453);}' + DIGIT)
      // Street wear on the hydrant enamel (seoul-hydrant: body red .42 and base red .19, below 0.9 m): uneven sun-faded paint,
      // chipped spots down to dark iron and grime with rust at the foot. Same pattern in model space on every hydrant (estimate).
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec3 c0=vColor.rgb;float hy=step(c0.g,.02)*step(c0.b,.02)*(step(abs(c0.r-.42),.02)+step(abs(c0.r-.19),.02))*step(vLY,.9);
if(hy>.5){float n=hyH(vLP*vec3(120.,90.,120.)),n2=hyH(vLP*vec3(9.,7.,9.));
diffuseColor.rgb*=.84+.28*n2;
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.15,2.2,2.)+vec3(.02,0.,0.),.3*smoothstep(.25,.85,vLY));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.055,.05),step(.97,n)*step(.4,n2)*.8);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.07,.035),(1.-smoothstep(-.05,.22,vLY))*(.55+.3*n2));}}`)
      .replace('#include <emissivemap_fragment>', (meta.frag || '#include <emissivemap_fragment>') + STAIR_GLASS + STAIR_BRICK + GOODS + CROSS + BOARD);
  };
  wearProp(mat, STAIR_WEAR);

  // The multi-draw pages get their own copy of this material: shared with the instancers, three rebuilt its shader key twice a frame
  // (batching on, then off). Same settings and onBeforeCompile, so the same program is reused.
  let bmat = null, docks = null;
  const bm = () => bmat ||= wearProp(Object.assign(mat.clone(), { onBeforeCompile: weather }), STAIR_WEAR);
  const meshes = [], fars = [], attached = [];
  // The other versions of each model file (data/prop-levels.json). The far one comes with the standard one, the detailed one when
  // the first instance is close enough. Without the list or a file the standard version is drawn at every distance.
  let levels = {};
  // Plastic, cloth, rubber, clay and painted ground: worn, but never rusty (prop-wear.js).
  const SOFT = /awning|canopy-|alley-bags|recycling|foam|umbrella|basin|crate|spring-rider|onggi|shade|playground|pallet|broom|squeegee|dustpan|wet-floor|chock|wedge|mat-|tile|watering|stool|school-yard|planter/;
  const CLEAN = /convenience-front|church-cross|glass-canopy|lantern|parking-lot|pitch-|turf|fountain/;
  // Park fountains: the model's water is frozen. Its two colours (scripts/lib/facility-props/water.mjs) are used by nothing else
  // there, so those triangles are left out of every version, and near a fountain fountains.js draws moving jets instead.
  const FOUNTAIN = /^plaza-fountain-/, SPRAY = [[.651, .776, .823], [.738, .823, .839]];
  function dry(g) {
    const c = g.attributes.color, ix = g.index, keep = [];
    for (let k = 0; k < ix.count; k += 3) {
      const v = ix.getX(k);
      if (!SPRAY.some(([r, y, b]) => Mabs(c.getX(v) - r) + Mabs(c.getY(v) - y) + Mabs(c.getZ(v) - b) < .02)) keep.push(v, ix.getX(k + 1), ix.getX(k + 2));
    }
    g.setIndex(keep);
  }
  let water = null, waterAt = 0;
  function runFountains(p, on) {
    if (water) return water.update?.(p, on);
    const slots = meshes.map((m, i) => [m, meta.files[i]]).filter(([m, f]) => m && FOUNTAIN.test(f));
    if (!importExt || performance.now() < waterAt || !slots.some(([m]) => m.count)) return;
    water = importExt('fountains.js')
      .then(F => { water = disposed ? {} : F.propFountains(THREE, scene, slots.map(([m, f]) => [m, /rect/.test(f)])); })
      .catch(() => { water = null; waterAt = performance.now() + 30000; });
  }
  // 화단(sedge-planter)의 겨울: 사초 잎은 마른 짚색, 가장자리 꽃은 흙 속으로 접는다. 잎이 지는 철(src/season.js 'bare')은 바깥에서 받는다(이 파일은 import하지 않는다)
  const bare = __lib.season?.().k === 'bare';
  const wither = g => {
    const P = g.attributes.position, C = g.attributes.color;
    for (let v = 0; v < P.count; v++) {
      const r = C.getX(v), gr = C.getY(v), b = C.getZ(v), y = P.getY(v), leaf = gr > r * 1.15 && gr > b * 1.6, soil = r < .1 && !leaf;
      if (leaf) { const k = .7 + gr * 1.6; C.setXYZ(v, .4 * k, .29 * k, .135 * k); }
      // 꽃과 꽃대: 테 안쪽(|z| < .22)에서 잎 줄기(가운데 |z| < .09)와 떨어진 낮은 정점
      if (!soil && y > .35 && y < .46 && Mabs(P.getZ(v)) > .1 && Mabs(P.getZ(v)) < .213 && Mabs(P.getX(v)) < .585 && !(leaf && y > .43)) P.setY(v, .34);
    }
    return g;
  };
  const strut = (i, g) => {
    if (bare && meta.files[i] === 'sedge-planter') wither(g);
    if (FOUNTAIN.test(meta.files[i])) dry(g);
    if (CLEAN.test(meta.files[i])) soften(g, .25); else if (SOFT.test(meta.files[i])) soften(g);
    // Billboard: the sheet and the lamps stay as BOARD draws them, the steel weathers and rusts like other street furniture
    if (i === 19) for (let v = 0, c = g.attributes.color, n = g.attributes.normal; v < c.count; v++) if (Mabs(c.getX(v) - .012) < .004 && Mabs(c.getZ(v) - .13) < .004 || c.getX(v) > .99) n.setXYZ(v, n.getX(v) * .25, n.getY(v) * .25, n.getZ(v) * .25);
    // Villa entrance: stone and aluminium never rust, whatever finish STAIR_GLASS gives them, and the number plate stays legible (soften() in prop-wear.js)
    if (i === 17) for (let v = 0, c = g.attributes.color, n = g.attributes.normal; v < c.count; v++) {
      const r = c.getX(v), y = c.getY(v) / r, b = c.getZ(v) / r, k = Mabs(y - .95) < .003 && Mabs(b - .882) < .004 || Mabs(y - 1.014) < .003 && Mabs(b - 1.05) < .004 ? .5 : r < .02 && b > 15 ? .25 : 1;
      if (k < 1) n.setXYZ(v, n.getX(v) * k, n.getY(v) * k, n.getZ(v) * k);
    }
    // 빌라 현관 캐노피 사선 지지대 2개(모델 정점 32개: |x| ≈ 1.28, 높이 2.48~3.08, 벽에서 0.42~1.18m, 이 조건에 드는 정점은 막대뿐, 검사로 확인)의 높이를 2.5m 기준 절반으로:
    //   위 끝(벽돌 기둥 앞면 z 0.44, 높이 3.06) → 2.78, 아래 끝(캐노피 윗면 안 2.5)은 그대로. 깊이 축소(C81b, 최소 0.5배)에서도 기둥 앞면,캐노피와 함께 줄어 붙어 있고 기울기 21°(1배)~38°(0.5배), 축소 시 거의 수직으로 솟던 막대 수정. 위 끝은 띠돌림(2.45~2.67m) 위
    if (i == 17) for (let a = g.attributes.position.array, v = 0; v < a.length; v += 3) if (Mabs(Mabs(a[v]) - 1.28) < .03 && a[v + 1] > 2.47 && a[v + 2] > .4) a[v + 1] = 1.25 + a[v + 1] / 2;
    return g;
  };
  const version = (i, tag, options) => loadGlbGeometries(assetUrl(`models/${meta.files[i]}-${tag}.glb`), options).then(l => strut(i, Object.values(l)[0]));
  const versions = i => {
    const v = levels[meta.files[i]];
    return { far: fars[i], ...v?.hi && { room: v.room, load: () => version(i, 'hi') } };
  };
  // A sparse batch can straddle the street while every prop lies outside
  // the camera. Refine Three's aggregate sphere only for small batches.
  const view = new THREE.Frustum(), matrix = new THREE.Matrix4(), sphere = new THREE.Sphere();
  function checkView(renderer, scene, camera) {
    const n = this.count, bounds = this.geometry.boundingSphere;
    if (n < 2 || n > 16 || !bounds || camera.isArrayCamera) return;
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    view.setFromProjectionMatrix(matrix, camera.coordinateSystem, camera.reversedDepth);
    for (let i = 0; i < n; i++) {
      this.getMatrixAt(i, matrix);
      sphere.copy(bounds).applyMatrix4(matrix).applyMatrix4(this.matrixWorld);
      if (view.intersectsSphere(sphere)) return;
    }
    this.hiddenCount = n;
    this.count = 0;
  }
  function restoreCount() {
    if (this.hiddenCount) { this.count = this.hiddenCount; this.hiddenCount = 0; }
  }
  const seats = [], bench = i => i === 15 || i === 69 || i === 148;
  const obstacles = [];
  let ready = 0, disposed = 0, lastC = -1, lastA = -1, lastX = 1e9, lastZ = 1e9, dtSum = 9, avT = 9;
  const m4 = new THREE.Matrix4(), scl = new THREE.Vector3();

  // 자료 받기: src/props/rooftop-props.js 가 넘긴 J(같은 주소의 fetch), 그 밖(chunks/bake-tiles.json)은 그대로 fetch
  const fetchJ = (u, options) => (J[u] ? J[u](options) : fetch(u, options));
  // A successful catalogue does not guarantee that all the models and
  // placement lists arrived. Retry only missing inputs, never replay a
  // callback that already added scene objects or collision sources.
  const loading = new Set(), retries = new Set();
  let retryPartsAt = Infinity, streetsChanged = false, detailsChanged = false;
  async function loadPart(url, read, publish, delay = 0) {
    const request = new AbortController();
    loading.add(request);
    const timer = setTimeout(() => request.abort(), 15000);
    let value;
    try {
      value = await read(url, { signal: request.signal });
    } catch (error) {
      const status = error?.status;
      if (disposed || (status && status < 500 && status !== 408 && status !== 429)) return;
      if (!delay) console.warn('[rooftop props] asset load failed', url, error);
      delay = Mmin(60000, (delay || 1500) * 2);
      const at = performance.now() + delay;
      retries.add({ url, read, publish, delay, at });
      retryPartsAt = Mmin(retryPartsAt, at);
      return;
    } finally {
      clearTimeout(timer);
      loading.delete(request);
    }
    try {
      publish(value, delay);
      if (delay && !disposed) refreshBy = Mmin(refreshBy, performance.now() + 80);
    } catch (error) {
      if (!disposed) console.warn('[rooftop props] asset setup failed', url, error);
    }
  }
  function retryParts(now) {
    if (!ready || now < retryPartsAt || loading.size >= 4) return;
    retryPartsAt = Infinity;
    for (const job of retries) {
      if (now < job.at || loading.size >= 4) {
        retryPartsAt = Mmin(retryPartsAt, job.at);
        continue;
      }
      retries.delete(job);
      loadPart(job.url, job.read, job.publish, job.delay);
    }
  }
  async function readList(url, options) {
    const r = await fetchJ(url, options);
    if (!r.ok) throw Object.assign(Error('HTTP ' + r.status), { status: r.status });
    return r.json();
  }
  const getJ = (url, apply) => loadPart(url, readList, rows => {
    if (disposed || !Array.isArray(rows)) return;
    const start = streams.length;
    rows.forEach(apply);
    for (let j = start; j < streams.length; j++) {
      const [i,x,z,yaw,o] = streams[j];
      if (bench(i)) seats.push([i,x,null,z,yaw,o]);
    }
  });
  // 명동8길 매대는 이미 거리 GLB 안에 있다. v의 월드 [x,z,yaw]를 기존 노점과
  // 같은 행렬 형식으로만 공유하고 그리기 목록이나 충돌체에는 두 번 넣지 않는다.
  let stallSource;
  // 명동 노점 불빛 (거리 사실감 23차): 수레, 가로등, 바닥 빛이 거리 GLB의 재질 둘에 함께 들어 있어 밤새 켜져 있었다.
  //   수레(seoul-markets.json all의 [x,z,yaw], 2.2 x 1.16 m)에 든 정점만 aStall(수레마다 해시 .25~1, 아니면 0)로 표시하고,
  //   영업 시간(lib/shop-hours.js streetStallHours) 밖에는 그 정점의 발광만 끈다. 마감 40분 전부터 수레마다 다른 때에 꺼진다(추정).
  //   가로등과 그 바닥 빛은 그대로다. 그리기 호출, 번들 크기 변화 없음. GLB를 다시 내보내도 같은 규칙이 적용된다.
  let stallAll = null, stallHours = null, stallT = 9, stallGroup = null;
  const uStallF = { value: 1 };
  function stallMask(mesh) {
    const g = mesh.geometry, P = g?.attributes?.position;
    if (!P || g.attributes.aStall) return;
    const a = new Float32Array(P.count), e = mesh.matrixWorld.elements, pad = mesh.material?.transparent ? 1.6 : .55;
    const at = stallShare(stallAll);
    for (let i = 0; i < P.count; i++) {
      const lx = P.getX(i), ly = P.getY(i), lz = P.getZ(i);
      a[i] = at(e[0] * lx + e[4] * ly + e[8] * lz + e[12], e[2] * lx + e[6] * ly + e[10] * lz + e[14], pad);
    }
    g.setAttribute('aStall', new THREE.BufferAttribute(a, 1));
    for (const m of [].concat(mesh.material)) {
      if (!m || m.userData.stallLit) continue;
      m.userData.stallLit = 1;
      const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
      m.onBeforeCompile = (sh, r) => {
        prev?.call(m, sh, r);
        sh.uniforms.uStallF = uStallF;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aStall;\nuniform float uStallF;\nvarying float vStallOn;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStallOn = aStall > 0. && (aStall - .25) / .75 >= uStallF ? 0. : 1.;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vStallOn;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vStallOn;');
      };
      m.customProgramCacheKey = () => (pk ? pk.call(m) : '') + 'stallLit';
      m.needsUpdate = true;
    }
  }
  // 켜진 수레 몫(0~1): 영업 중 1, 마감 40분 전부터 줄어 마감에 0, 영업 밖 0
  const stallLit = (h, hours) => !hours || !(h >= hours[0] && h < hours[1]) ? 0 : Mmin(1, (hours[1] - h) / .67);
  function stallLights(dt, p) {
    stallHours ||= globalThis.__koopStallHours; // lib/shop-hours.js가 올려 둔다 (이 파일은 아무것도 import하지 않는다)
    if (!stallAll || !stallHours || (stallT += dt) < .5 || Mabs(p.x - 592) > 560 || Mabs(p.z - 421) > 560) return;
    stallT = 0;
    const G = globalThis.__game, h = G?.hour ?? G?.clockH?.();
    uStallF.value = Number.isFinite(h) ? stallLit(h, stallHours(592, 421)) : 1;
    const root = scene.children.find(g => g.name === 'seoul-hero-landmarks');
    stallGroup = root?.children.find(g => g.name === 'lm-near-myeongdong-street') || null;
    if (stallGroup) for (const m of stallGroup.children) if (m.isMesh && !m.geometry?.attributes?.aStall) { m.updateMatrixWorld(true); stallMask(m); }
  }
  function market(row) {
    [row.a, row.m, row.s].forEach((a, gi) => a.forEach(([la, lo, y]) => streams.push([40 + gi, toX(lo), toZ(la), y])));
    if (row.id !== 'myeongdong-central' || !Array.isArray(row.v) || stallSource) return;
    if (Array.isArray(row.all)) stallAll = row.all.filter(p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite));
    const rows = row.v.filter(p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite));
    if (!rows.length) return;
    let root, group, marker, dem;
    // 저사양도 실제 근거리 GLB만 확인한다. 카메라 밖으로 숨긴 경우와
    // 장면 전환 중 그룹만 남은 경우에는 상인과 구매 모두 비활성이다.
    stallSource = scene.userData.myeongdongStalls = (x,z) => {
      if (disposed || Mabs(x-570) > 155 || Mabs(z-465) > 280) return;
      if (root?.parent !== scene) root = scene.children.find(g => g.name === 'seoul-hero-landmarks');
      if (!root?.visible) return;
      if (group?.parent !== root) {
        group = root.children.find(g => g.name === 'lm-near-myeongdong-street');
        marker = null;
      }
      if (!group?.visible || !group.children.some(m => m.isMesh && m.visible && m.material?.visible !== false)) return;
      if (!marker || dem !== streamer.committedCount) {
        marker ??= Object.assign(new THREE.Object3D(), { name: row.id, instanceMatrix: { array: new Float32Array(rows.length * 16) } });
        dem = streamer.committedCount;
        marker.count = 0;
        for (const [px,pz,yaw] of rows) {
          const y = heightAt(px,pz);
          if (Number.isFinite(y)) m4.makeRotationY(yaw).setPosition(px,y,pz).toArray(marker.instanceMatrix.array, 16 * marker.count++);
        }
      }
      if (marker.count) return marker;
    };
  }
  // A player can see 400 m. Keep the four intersecting kilometre tiles
  // and a few recent streets, in arrival order for equal-distance props.
  const tiles = new Map(), pending = new Map(), failures = new Map();
  const startTile = v => Math.floor((v - 500) / 1000);
  let index, west, north, visit = 0, retryAt = Infinity, refreshBy = Infinity;
  const inside = (tile, tx, tz) => tile.tx >= tx && tile.tx <= tx + 1 && tile.tz >= tz && tile.tz <= tz + 1;
  function localTiles(px, pz) {
    const tx = startTile(px), tz = startTile(pz), out = [];
    for (const tile of tiles.values()) if (inside(tile, tx, tz)) out.push(tile);
    return out;
  }
  function cancel(key, request) {
    pending.delete(key);
    clearTimeout(request.timer);
    request.controller.abort();
  }
  // The convenience store fronts are invented places. None stands before a wall whose real signs are recorded (street-signs.js).
  async function withoutStores(rows) {
    const slot = meta.files.indexOf('seoul-convenience-front'), stores = rows.filter(r => r[0] === slot);
    if (!stores.length) return rows;
    try {
      const signs = await import(/* @vite-ignore */ new URL('props-ext/street-signs.js', document.baseURI).href);
      await Promise.all([...new Set(stores.map(r => Math.floor(r[1] / 500) + ',' + Math.floor(r[3] / 500)))].map(k => signs.want(...k.split(',').map(Number))));
      return rows.filter(r => r[0] !== slot || !signs.onReal(r[1], r[3], Math.sin(r[4]), Math.cos(r[4])));
    } catch { return rows; }
  }
  async function requestTile(key, tx, tz) {
    const url = assetUrl(key == null ? 'chunks/bake-tiles.json' : `chunks/bake_${key}.json`);
    const request = { tx, tz, controller: new AbortController() };
    pending.set(key, request);
    request.timer = setTimeout(() => request.controller.abort(), 15000);
    try {
      const response = await fetchJ(url, { signal: request.controller.signal });
      if (pending.get(key) !== request) return;
      if (!response.ok) throw Error('HTTP ' + response.status);
      const rows = await response.json();
      if (pending.get(key) !== request) return;
      if (!Array.isArray(rows)) throw Error('Invalid placement list');
      if (key == null) {
        if (!rows.every(k => typeof k === 'string' && /^-?\d+_-?\d+$/.test(k))) throw Error('Invalid placement key');
        index = new Set(rows);
        retryAt = 0;
      } else {
        // Publish the whole file together. A truncated or misrouted file
        // must never leave half a collision grid behind on the next read.
        if (!rows.every(r => Array.isArray(r) && r.length >= 5 && r.length <= 8 && r.every(Number.isFinite)
          && Number.isInteger(r[0]) && r[0] >= 0 && r[0] < meta.files.length
          && Math.floor(r[1] / 1000) === tx && Math.floor(r[3] / 1000) === tz))
          throw Error('Invalid placement row');
        const kept = await withoutStores(rows);
        if (pending.get(key) !== request) return;
        tiles.set(key, { tx, tz, rows: kept, seats: kept.filter(r => bench(r[0])), visit });
        if (tiles.size > 16) {
          let oldest;
          for (const [k, tile] of tiles) if (!inside(tile, west, north) && (!oldest || tile.visit < oldest.visit))
            oldest = { key: k, visit: tile.visit };
          tiles.delete(oldest.key);
        }
        // Group files arriving together, but never let a slow neighbour
        // keep a completed street out of the scene for the whole timeout.
        refreshBy = Mmin(refreshBy, performance.now() + 80);
      }
      failures.delete(key);
    } catch (error) {
      if (pending.get(key) !== request) return;
      const previous = failures.get(key);
      if (!previous) console.warn('[rooftop props] placement load failed', url, error);
      const delay = Mmin(60000, (previous?.delay || 1500) * 2);
      const at = performance.now() + delay;
      failures.set(key, { at, delay });
      retryAt = Mmin(retryAt, at);
    } finally {
      clearTimeout(request.timer);
      if (pending.get(key) === request) pending.delete(key);
    }
  }
  function updateTiles(p) {
    const now = performance.now();
    retryParts(now);
    if (refreshBy < Infinity && ((!pending.size && !loading.size) || now >= refreshBy)) {
      refreshBy = Infinity;
      nearDEM = NaN;
      dtSum = 9;
      lastC = -1;
    }
    if (!index) {
      if (now >= retryAt) { retryAt = Infinity; requestTile(null); }
      return;
    }
    const tx = startTile(p.x), tz = startTile(p.z);
    if (tx === west && tz === north && now < retryAt) return;
    west = tx; north = tz; visit++; retryAt = Infinity;
    for (const [k, request] of pending) if (!inside(request, tx, tz)) cancel(k, request);
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      const x = tx + a, z = tz + b, k = x + '_' + z;
      if (!index.has(k) || pending.has(k)) continue;
      const tile = tiles.get(k);
      if (tile) { tile.visit = visit; continue; }
      const failure = failures.get(k);
      if (failure && failure.at > now) retryAt = Mmin(retryAt, failure.at);
      else requestTile(k, x, z);
    }
  }
  // A missing catalogue cannot seed any mesh or obstacle. Retry it before
  // starting the parallel model loads, never after adding part of a scene.
  let catalogDelay = 0, catalogRetry = Infinity, catalogRequest;
  async function initialize() {
    const request = catalogRequest = new AbortController();
    const timer = setTimeout(() => request.abort(), 15000);
    try {
      const r = await fetchJ('data/rooftop-props-meta.json', { signal: request.signal });
      if (disposed) return;
      if (!r.ok) throw Error('HTTP ' + r.status);
      const d = await r.json();
      if (!Array.isArray(d?.files) || !d.files.length || !d.files.every(f => typeof f === 'string' && f)
        || !Array.isArray(d.cr) || !d.cr.every(Number.isFinite)
        || !d.obstacles || typeof d.obstacles !== 'object' || Array.isArray(d.obstacles)
        || !Object.values(d.obstacles).every(list => Array.isArray(list) && list.every(box =>
          Array.isArray(box) && box.length === 5 && box.every(Number.isFinite))))
        throw Error('Invalid prop catalogue');
      meta = d;
    } catch (error) {
      if (!disposed) {
        if (!catalogDelay) console.warn('[rooftop props] meta load failed', error);
        catalogDelay = Mmin(60000, (catalogDelay || 1500) * 2);
        catalogRetry = performance.now() + catalogDelay;
      }
      return;
    } finally {
      clearTimeout(timer);
      catalogRequest = null;
    }
    if (disposed) return;
    meshes.length = meta.files.length;
    meshes.fill(null);
    try {
      const r = await fetchJ('data/prop-levels.json');
      if (r.ok) levels = await r.json();
    } catch {}
    if (disposed) return;
    await Promise.all([
      ...meta.files.map((f, i) => levels[f]?.far && version(i, 'far').then(g => { fars[i] = g; }).catch(() => {})),
      ...meta.files.map((f, i) => loadPart(assetUrl(`models/${f}.glb`), loadGlbGeometries, (l, recovered) => {
        const [g, ...unused] = Object.values(l);
        unused.forEach(geometry => geometry.dispose());
        if (!g) return;
        if (disposed) return g.dispose();
        strut(i, g);
        const im = new THREE.InstancedMesh(g, mat, i == 17 ? 400 : i == 10 ? 600 : 200); // 빌라 현관(17)만 상한 400, C82*C83로 편의점,차양 자리가 현관으로 바뀌어 밀집 다세대 지역(망원,성북)에서 200을 넘음. 아래 상한 검사는 버퍼 크기(instanceMatrix.count)로
        im.name = f; im.count = 0; im.frustumCulled = true; im.visible = false;
        im.onBeforeRender = checkView;
        im.onAfterRender = restoreCount;
        scene.add(meshes[i] = im);
        // 대여소에 세워 둔 따릉이는 플레이어가 빌려 타는 자전거와 같은 모델이다. 대여소 모델에는 거치대만 있다.
        if (f === 'seoul-crosswalk-shade') foldShade(im);
        if (f === 'ddareungi-station') import(dockedBikesUrl()).then(async m => {
          await m.bikesForDocks();
          if (disposed) return;
          docks = m.dockBikes(THREE, scene, im, mat);
          streetsChanged = true; lastC = -1;
        }).catch(() => {});
        if (recovered) {
          if (i < 43) streetsChanged = true;
          else detailsChanged = true;
        }
      })),
      requestTile(null),
      getJ('data/seoul-streams.json', k => [k.s, k.l].forEach((a, gi) => a.forEach(([la, lo, y]) => streams.push([38 + gi, toX(lo), toZ(la), y])))),
      getJ('data/seoul-markets.json', market),
      getJ('data/seoul-community-props.json', k => meta.ck?.forEach((c, gi) => k[c]?.forEach(([la, lo, y, o = 0]) => streams.push([43 + gi, toX(lo), toZ(la), y, o])))),
    ]);
    if (disposed) return;
    if (tex && (renderer?.extensions?.has('WEBGL_multi_draw') || renderer?.drawsLists)) for (let i = 0; i < meshes.length; i++)
      if ((ALONE.includes(i) || i >= 43 + (meta.ck?.length || 0)) && meshes[i] && levels[meta.files[i]]) {
      const v = versions(i);
      attached.push(attachLevels({ THREE, scene, mesh: meshes[i], far: v.far, hi: v.load }));
    }
    ready = 1; lastC = -1;
  }
  // 접힌 그늘막: 편 그늘막과 같은 자리(행렬을 함께 씀)에 덮개를 씌워 묶은 모습. 접는 철이 처음 올 때 받는다
  let fold = null;
  const foldShade = open => {
    let asked = false, L = null, gone = false;
    const file = t => loadGlbGeometries(assetUrl(`models/seoul-crosswalk-shade-folded${t}.glb`)).then(l => soften(Object.values(l)[0]));
    fold = { mesh: null, show(on) {
      if (on && !asked) {
        asked = true;
        file('').then(g => {
          if (gone) return g.dispose();
          const m = fold.mesh = new THREE.InstancedMesh(g, mat, open.instanceMatrix.count);
          m.name = 'seoul-crosswalk-shade-folded'; m.instanceMatrix.dispose?.(); m.instanceMatrix = open.instanceMatrix; m.visible = false; scene.add(m);
          if (tex && (renderer?.extensions?.has('WEBGL_multi_draw') || renderer?.drawsLists)) L = attachLevels({ THREE, scene, mesh: m, far: () => file('-far'), hi: () => file('-hi') });
        }).catch(() => { asked = false; });
      }
      const m = fold.mesh; if (!m) return;
      m.count = open.count; m.boundingSphere = open.boundingSphere; m.visible = on && open.count > 0;
    }, dispose() { gone = true; L?.dispose(); const m = fold.mesh; if (m) { scene.remove(m); m.geometry.dispose(); m.dispose(); } fold = null; } };
  };
  const readyPromise = initialize();

  // 놓기는 그림자 배열(shM, 칸 수 shN)에 먼저 쓰고, 다 되면 한 프레임에 복사해 바꾼다(행렬 계산을 여러 프레임에 나눔)
  const shM = [], shN = [];
  const put = (obs, bis, i, x, y, z, yaw, sx = 1, sy = 1, sz = 1) => {
    const m = meshes[i];
    if (!m || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !Number.isFinite(yaw) || !Number.isFinite(sx) || !Number.isFinite(sy) || !Number.isFinite(sz)) return;
    const cap = m.instanceMatrix.count, n = shN[i] | 0;
    if (n >= cap) return;
    let A = shM[i]; if (!A || A.length !== cap * 16) A = shM[i] = new Float32Array(cap * 16);
    m4.makeRotationY(yaw).scale(scl.set(sx, sy, sz)).setPosition(x, y, z).toArray(A, n * 16); shN[i] = n + 1;
    i == 19 && bis.push({ x, y, z, yaw, s: sx });
    const boxes = meta.obstacles[i];
    if (!boxes) return;
    const e = m4.elements;
    for (const bounds of boxes) {
      const [cx, cz, hx, hz, h] = bounds;
      // the box is kept as an obstacle: an array of exactly 8 doubles (push grew it to 17 slots); .5 makes the literal a double array
      const pts = [.5, .5, .5, .5, .5, .5, .5, .5];
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 0; k < 4; k++) {
        const u = cx + (k % 3 ? hx : -hx), v = cz + (k < 2 ? -hz : hz);
        const wx = x + e[0] * u + e[8] * v, wz = z + e[2] * u + e[10] * v;
        pts[k * 2] = wx; pts[k * 2 + 1] = wz;
        x0 = Mmin(x0, wx); x1 = Mmax(x1, wx);
        z0 = Mmin(z0, wz); z1 = Mmax(z1, wz);
      }
      const box = { pts, x0, x1, z0, z1, top: y + h * sy, base: y, kind: bounds === boxes[0] ? meta.files[i] : '' };
      // The mechanical room belongs to its roof, a stepping stone to its
      // stream bed. Neither is a wall through the storeys below it.
      if (i === 1 || i === 38) box.low = y - 1.7;
      if (i === 11) box.hydrant = Math.round(x*4) + ',' + Math.round(z*4);
      // A fence stops people and cars (push) but not the arm of a street lamp above it (hits, which knows no height): as a rail, with bx and rt.
      if (i === 10) { box.bx = 0; box.rt = y - 1; }
      obs.push(box);
    }
  };

  // 다시 놓기는 생성기: 계산은 프레임마다 4 ms씩 나눠 하고(놓을 자리는 S에 모음), 다 모이면 한 프레임에 한꺼번에 바꿔 넣는다(반쯤 놓인 모습 없음).
  //   글자판(옥상 광고판, 아파트 동 번호, 고층 이름)은 그다음 프레임들에 하나씩. 첫 배치와 브라우저가 아닌 곳(node 테스트)은 한 번에 끝까지.
  let gen = null, sliceT = 0;
  const streamHeight = (sl,x,z,yaw) => {
    const r = meta.cr[sl - 38], c = Mcos(yaw) * r, s = Msin(yaw) * r, h0 = heightAt(x, z), h1 = heightAt(x + c, z - s), h2 = heightAt(x - c, z + s);
    return (sl > 42 ? Mmin(h0, h1, h2) - .015 : Mmin(Mmax(h0, h1, h2), Mmin(h0, h1, h2) + .25));
  };
  function placeBatch(m, i, reuseSeats = false) {
    const attr = m.instanceMatrix, n = Mmin(shN[i] | 0, attr.count);
    const sameCount = m.count === n;
    m.count = n;
    if (!n) return false;
    // At most four nearby seats. A terrain commit or a short walk often keeps all four.
    const src = shM[i], len = n * 16;
    if (reuseSeats && sameCount) {
      let k = 0;
      while (k < len && attr.array[k] === src[k]) k++;
      if (k === len) return false;
    }
    attr.array.set(src.subarray(0, len));
    // A batch can be hidden for several rebuilds. The latest prefix replaces all older writes.
    attr.clearUpdateRanges();
    if (n < attr.count) attr.addUpdateRange(0, len);
    attr.needsUpdate = true;
    return true;
  }
  // Same instance matrices and obstacle boxes as the full street. Keep
  // occupied benches when walking away, including a change of quality.
  let nearCount = -1, nearX, nearZ, nearDEM;
  const nearbySeats = (px, pz) => {
    if (nearCount === seats.length && nearDEM === streamer.committedCount && d2(px,pz,nearX,nearZ) < 16) return;
    // On entry from a combined street batch the individual sphere may be stale.
    const reuse = nearCount >= 0;
    nearCount = seats.length; nearX = px; nearZ = pz; nearDEM = streamer.committedCount;
    const npc = globalThis.__game?.npc, held = [], near = [];
    for (const list of [npc?.active, npc?.crowd]) if (list) for (const a of list) if (a.st?.trail) held.push(a.st);
    for (const list of [seats, ...localTiles(px, pz).map(tile => tile.seats)]) for (const r of list) {
      const d = d2(r[1],r[3],px,pz);
      if (d > 40000 || !meshes[r[0]]) continue;
      const keep = held.some(s => d2(r[1],r[3],s.x,s.z) < .16);
      if (d < 900 || keep) near.push([keep ? d-40001 : d, r]);
    }
    near.sort((a,b) => a[0]-b[0]);
    obstacles.length = shN.length = 0;
    for (let i=0; i<Mmin(4, near.length); i++) {
      const r = near[i][1];
      if (r[2] != null) put(obstacles,null,...r);
      else {
        const [sl,x,,z,yaw,o] = r;
        put(obstacles,null,sl,x,streamHeight(sl,x,z,yaw)+o,z,yaw);
      }
    }
    obstacles._v = (obstacles._v | 0) + 1; // 충돌 격자(streamer _bc)가 다시 만들어지게
    for (const i of [15,69,148]) {
      const m = meshes[i];
      if (m && placeBatch(m, i, reuse)) m.computeBoundingSphere();
    }
  };

  const over = () => performance.now() - sliceT > 4;
  // Baked heights assume a 24 cm kerb everywhere, so where the pavement is flush or missing a rack or planter hung in the air, and
  // elsewhere it sank. Things that stand on the ground take the surface really drawn there, unless it is too far off (a deck, a roof).
  let stands = null; // slots, read from the catalogue once it is loaded
  const settle = (x, y, z) => { const g = coll.surfaceAt?.(x, z, y); return Mabs(g - y) < .5 ? g : y; };
  // One signal cabinet in four stood on the asphalt beside the kerb, some bins on the yellow guiding blocks: these move to the nearest free
  // paving within 2.4 m. One that finds none and has its middle on the road is left out.
  const SHARE = { 'parcel-locker': .02, 'seoul-postbox': .2 }, LITTER = 'park-litter-bin-illustrative-service-hinges', TOTEM = 'seoul-subway-totem', KERBSIDE = new Set(['seoul-signal-box', 'seoul-hydrant', 'seoul-postbox', 'parcel-locker', 'seoul-crosswalk-shade', 'bike-rack', TOTEM, LITTER]);
  const guides = new WeakMap(), spots = new Map(), EDGE = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
  const guidesOf = (x, z) => {
    const rows = scene.userData.roadCoverRows?.(Math.floor(x / 500), Math.floor(z / 500));
    if (rows && !guides.has(rows)) guides.set(rows, rows.filter(r => r[4] === 3 || r[4] === 4));
    return rows && guides.get(rows);
  };
  // R: half the width of the prop
  // mouth: it may stand in front of a crossing, as a shade for those who wait does. The rest leaves the way free (a signal cabinet stood in
  // the middle of a landing at Sinchon) where there is room within 5 m
  const offRoad = (x, z, R, mouth) => {
    const key = x + ',' + z, old = spots.get(key);
    if (old !== undefined) return old; // the prop itself is in the collider from now on: decide once
    if (!coll.kindAt) return [x, z];
    const g = guidesOf(x, z), clear = (X, Z, ok) => EDGE.every(([a, b]) => ok(coll.kindAt(X + a * R, Z + b * R)))
      && !(Mabs((coll.walkEdge?.(X, Z) ?? 9) - 2.35) < .15 + R * .75) // the yellow guide strip (keep-clear.js STRIP)
      && !g?.some(r => { const dx = X - r[0], dz = Z - r[2], c = Mcos(r[3]), s = Msin(r[3]); return Mabs(dx * c - dz * s) < r[5] / 2 + R && Mabs(dx * s + dz * c) < r[6] / 2 + R; });
    const find = (most, free) => {
      if (clear(x, z, k => k !== 1) && free(x, z)) return [x, z];
      for (let d = .4; d < most; d += .4) for (let k = 0; k < 8; k++) {
        const X = x + Mcos(k * Math.PI / 4) * d, Z = z + Msin(k * Math.PI / 4) * d;
        if (clear(X, Z, q => q === 2) && free(X, Z) && !coll.hits?.({ x: X, z: Z }, R)) return [X, Z];
      }
    };
    let at = !mouth && line?.crossing(x, z, 7) && find(5, (X, Z) => !line.crossing(X, Z, 7)) || find(2.5, () => true) || null;
    if (!at && coll.kindAt(x, z) !== 1) at = [x, z];
    if (g && (line || !importExt)) spots.set(key, at);
    return at;
  };
  // Bike stations and public toilets that stand on a carriageway (roads were drawn again after they were placed: some stood in the middle of
  // a bus lane): the nearest paving within 30 m that holds the whole of it, clear of the guide strip, of crossings and of other things. null: none, left out.
  const WIDE = { 'ddareungi-station': [2.7, .95], 'public-toilet': [3.2, 2.2] }, moved = new Map();
  const ontoPaving = (i, x, y, z, yaw) => {
    const key = i + ',' + x + ',' + z, old = moved.get(key);
    if (old !== undefined) return old;
    if (coll.kindAt?.(x, z) !== 1) return [x, z];
    const [hx, hz] = WIDE[meta.files[i]], c = Mcos(yaw), s = Msin(yaw), pts = [];
    for (const u of [0, 1, -1, .5, -.5]) for (let v = -1; v <= 1; v += .25) pts.push([c * u * hx + s * v * hz, c * v * hz - s * u * hx]);
    const g = line && guidesOf(x, z);
    for (let d = 1; d <= 30; d += 1) for (let k = 0; k < 24; k++) {
      const X = x + Mcos(k * Math.PI / 12) * d, Z = z + Msin(k * Math.PI / 12) * d;
      if (pts.every(([a, b]) => coll.kindAt(X + a, Z + b) === 2) && pts.every(([a, b]) => !(Mabs((coll.walkEdge?.(X + a, Z + b) ?? 9) - 2.35) < .25) && !coll.hits?.({ x: X + a, z: Z + b, y }, .5))
        && !guidesOf(X, Z)?.some(r => d2(r[0], r[2], X, Z) < (hx + 1) ** 2) && !(line && pts.some(([a, b]) => line.crossing(X + a, Z + b)))) { if (g) moved.set(key, [X, Z]); return [X, Z]; }
    }
    if (g) moved.set(key, null);
    return null;
  };
  // Fences in runs along the kerb and planters in line with the trees (kerb-line.js); the baked places until it is here.
  // Convenience stores on a narrow pavement: the ice cream chest and the water packs of the model (freezer x -1.78, water x 1.75, up to 1 m
  // off the wall) stood on the yellow guide strip or its tiles. Such a store gets a scale no other prop has, TIDY, and the vertex shader
  // above folds these goods into the wall.
  const FRONTS = new Set(['seoul-convenience-front', 'commercial-awning', 'building-glass-canopy', 'market-stall-awning', 'market-standing-sign']);
  const STORE = 'seoul-convenience-front', TIDY = [.9965, .9935];
  let keep = null;
  if (importExt && coll.kindAt && coll.warmAt) importExt('keep-clear.js').then(K => { if (!disposed) { keep = K.keepClear(scene, coll); lastC = -1; } }).catch(() => {});
  const crowded = (x, z, yaw) => [[1.75, .7], [-1.78, .66]].some(([u, v]) => keep.tactile(x + Mcos(yaw) * u + Msin(yaw) * v, z - Msin(yaw) * u + Mcos(yaw) * v, .3));
  // Subway vents (a concrete box about 3 m long): baked in the middle of the pavement, many lay across the guide strip. Such a vent moves
  // straight toward the kerb or the shops, at most 1.8 m, to the nearest place where its whole box leaves strip and road free. No place: it stays.
  const VENT = 'seoul-vent-illustrative-side-louvers-drip-groove', vents = new Map();
  const besideStrip = (i, x, y, z, yaw) => {
    const key = x + ',' + z, old = vents.get(key), box = meta.obstacles[i]?.[0];
    if (old || !box) return old || [x, z];
    const [cx, cz, hx, hz] = box, c = Mcos(yaw), s = Msin(yaw), pts = [];
    for (const u of [-hx, 0, hx]) for (const v of [-hz, -hz / 2, 0, hz / 2, hz]) pts.push([c * (cx + u) + s * (cz + v), c * (cz + v) - s * (cx + u)]);
    const every = (X, Z, f) => pts.every(([a, b]) => f(X + a, Z + b));
    const off = (X, Z) => every(X, Z, (a, b) => !keep.tactile(a, b, .15));
    let at = [x, z];
    if (!off(x, z)) search: for (let d = .2; d < 1.9; d += .2) for (const k of [d, -d]) {
      const X = x + s * k, Z = z + c * k;
      // the vent itself may be in the collider already: only things on the side it moves to count
      if (off(X, Z) && every(X, Z, (a, b) => coll.kindAt(a, b) !== 1) && !pts.some(([a, b]) => (a * s + b * c) * k > 0 && coll.hits?.({ x: X + a + s * Math.sign(k) * .1, z: Z + b + c * Math.sign(k) * .1, y }, .08) && Mabs((X + a - x) * s + (Z + b - z) * c) > hz + .1)) { at = [X, Z]; break search; }
    }
    if (at[0] !== x || at[1] !== z) vents.set(key, at); // unmoved: asked again, the roads of the next chunk may still be on their way
    return at;
  };
  // Litter bins of the streets of Seoul where the city lists them (scripts/build-seoul-street-bins.py), with those baked for parks and gates
  let bins = null;
  function streetBins(px, pz, S) {
    if (Mabs(px) > 25e3 || Mabs(pz) > 25e3) return;
    if (!bins) {
      bins = {};
      fetchJ('data/seoul-street-bins.json').then(r => r.ok ? r.json() : null).then(d => { if (d?.tiles && !disposed) { bins = d.tiles; lastC = -1; } }).catch(() => { });
      return;
    }
    const i = meta.files.indexOf(LITTER), shelters = scene.userData.xsP || [], T = v => Math.floor(v / 500), had = S.filter(a => a[0] === i);
    for (let tx = T(px - 300); tx <= T(px + 300); tx++) for (let tz = T(pz - 300); tz <= T(pz + 300); tz++) {
      const t = bins[tx + ',' + tz] || [];
      for (let k = 0; k < t.length; k += 3) {
        let x = tx * 500 + t[k] / 10, z = tz * 500 + t[k + 1] / 10;
        if (d2(x, z, px, pz) > 9e4) continue;
        const s = shelters.find(s => d2(s.x, s.z, x, z) < 14);          // beside the shelter, not in it
        if (s) { const e = ((x - s.x) * s.tx + (z - s.z) * s.tz < 0 ? -1 : 1) * 3.9; x = s.x + s.tx * e; z = s.z + s.tz * e; }
        if (!had.some(a => d2(a[1], a[3], x, z) < 100)) S.push([i, x, heightAt(x, z), z, t[k + 2] * Math.PI / 180]);
      }
    }
  }
  let line = null, waits = 0, seenT, seenL, seenG, seenB, seenM; // waits: planters left out until the trees and lamps beside them are known
  if (importExt && coll.kindAt && coll.hasRoad) importExt('kerb-line.js').then(K => { if (!disposed) { line = K.kerbLine(coll); lastC = -1; } }).catch(() => {});
  function* rebuildGen(px, pz) {
    if (!ready) return;
    stands ||= new Set(meta.files.flatMap((f, i) => /^(seoul-(bollard-fence|hydrant|subway-totem|crosswalk-shade|signal-box|postbox)|ddareungi-station|bike-rack|parcel-locker|sedge-planter|park-litter-bin|clothes-bin|recycling-bins|yeouido-phone-booth|alley-bags-\d)/.test(f) ? i : []));
    const S = [], stage = (...a) => S.push(a);
    gInfo.length = 0;
    let n19 = 0;
    const seen = new Set();
    sNames.length = 0; // 거리 소품은 빌드 단계로, 옥상 광고판용 상호 목록만 모음
    for (const g of streamer.root?.children || []) for (const c of g.children) c.userData.signInfo && sNames.push(...c.userData.signInfo);
    if (over()) yield; // 준비 단계(상호 목록, 도로 선분 모으기)도 4 ms 조각을 넘기면 다음 프레임으로
    // 아래에서 보는 건물은 모두 플레이어 900 m 안이라, 그 밖의 캠퍼스 다각형은 미리 뺀다 (결과 같음, 건물마다 전 다각형을 돌던 비용 제거)
    const zN = []; zones.forEach(p => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i + 1 < p.length; i += 2) { const x = p[i], z = p[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } if (x1 > px - 900 && x0 < px + 900 && z1 > pz - 900 && z0 < pz + 900) zN.push([p, x0, x1, z0, z1]); });
    const lN = lms.filter(l => Mabs(l.x - px) < 900 + l.r + (l.margin || 0) + 8 && Mabs(l.z - pz) < 900 + l.r + (l.margin || 0) + 8);
    const blk = (x, z, r = 8) => lN.some(l => inHeroLandmarkExclusion(l, x, z, r)) || zN.some(q => x >= q[1] && x <= q[2] && z >= q[3] && z <= q[4] && pointInPoly(x, z, q[0]));
    const allSegs = streamer.roadSegsAround?.(px, pz, 460, 5) || [];
    if (over()) yield;
    // 병합: 통합본 충돌체 목록엔 파라펫 띠(in),옥상 부속(옥탑방,물탱크 등, 둘 다 소속 건물 표식 bx 보유, streamer _gNum과 같은 기준)이 건물과 따로 들어 있음 → 동 루프에서 빼야 입면 소품(villa-stair-entry 등)이 띠마다 중복,200개 상한 선점하지 않음
    let it = 0;
    for (const list of [...coll.byChunk.values()]) bld: for (const b of list) {
      if (!(++it & 15) && over()) yield;
      const P = b.pts;
      if (b.fittedRoof || b.est || b.tank || b.ledge || b.bx !== undefined || !P || P.length < 6 || Mabs(P[0] - px) > 880 || Mabs(P[1] - pz) > 880) continue;
      const n = P.length >> 1;
      let cx = 0, cz = 0, bestL = 0, ux = 1, uz = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], ex = P[j * 2] - x, ez = P[j * 2 + 1] - z, L = Mhypot(ex, ez);
        cx += x; cz += z;
        if (L > bestL) { bestL = L; ux = ex / L; uz = ez / L; }
      }
      cx /= n; cz /= n;
      const d = Mhypot(cx - px, cz - pz);
      if (!Number.isFinite(d) || d > 850) continue;
      const bk = (cx | 0) * 1e5 + (cz | 0);
      // The two screens at the junction have their own gantries.
      if (Mabs(cx - 4311.84) < 1 && Mabs(cz - 7570.58) < 1 ||
          Mabs(cx - 4393.5) < 1 && Mabs(cz - 7516.8) < 1) continue;
      // 에그옐로우 전용 옥상 프레임과 간판을 가리는 임의 광고판을 만들지 않는다.
      if (seen.has(bk) || blk(cx, cz) || Mabs(cx + 2282) < 1 && Mabs(cz - 9493) < 1 ||
          Mabs(cx - 653.47) < 1 && Mabs(cz + 453.7) < 1) continue; // Seoul YMCA has its own letters (props-ext/jongno-street.js)
      seen.add(bk);

      const gy = heightAt(cx, cz);
      if (!Number.isFinite(b.top) || !Number.isFinite(gy)) continue;
      const h = b.top - gy;
      if (h < 2.6) continue;
      const hv = Mabs(Msin(cx + cz * 7) * 997) % 1;

      if (b.ridge || h < 22) continue;
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (let i = 0; i < n; i++) {
        const u = P[i * 2] * ux + P[i * 2 + 1] * uz, v = -P[i * 2] * uz + P[i * 2 + 1] * ux;
        u0 = Mmin(u0, u); u1 = Mmax(u1, u); v0 = Mmin(v0, v); v1 = Mmax(v1, v);
      }
      let uS = u1 - u0, vS = v1 - v0;
      if (vS > uS) { [uS, vS] = [vS, uS]; [ux, uz] = [-uz, ux]; }
      const yaw = Matan2(-uz, ux);

      // The gabled crown with dormers belongs to apartment slabs (use 1). Offices keep a flat roof.
      if (b.k === 1 && vS >= 10 && uS >= 18 && uS / vS >= 1.6 && h <= 92 && hv < .85) {
        const sX = clamp(uS * .032, .7, 2.2), sZ = clamp(vS * .064, .6, 1.5);
        if (inRect(P, cx, cz, ux, uz, 10 * sX, 5 * sZ, 0)) {
          stage(3, cx, b.top, cz, yaw, sX, clamp(.85 + sZ * .2, .95, 1.22), sZ); continue;
        }
      }
      if (d < 640 && h <= 65 && vS >= 8 && uS >= 12 && !b.pil && !(cx > -550 && cx < 420 && cz > -950 && cz < 400) && meshes[19] && n19 < 200 && (h < 34 ? hv < .45 : hv >= .72)) {
        const rs = clamp(uS * .046, .85, 1.32);
        let ry = yaw, fx = Msin(ry), fz = Mcos(ry);
        const ns = allSegs.find(s => s.w >= 10 && Mabs((s.ax + s.bx) * .5 - cx) < 70 && Mabs((s.az + s.bz) * .5 - cz) < 70);
        if (ns && ((ns.ax + ns.bx) * .5 - cx) * fx + ((ns.az + ns.bz) * .5 - cz) * fz < 0) { ry += Math.PI; fx = -fx; fz = -fz; }
        const off = Mmax(0, vS * .5 - 2.3 * rs), sx = cx + fx * off, sz = cz + fz * off;
        if (inRect(P, sx, sz, ux, uz, 4.8 * rs, 1.75 * rs, 0)) { stage(19, sx, b.top, sz, ry, rs, rs, rs); n19++; continue; }
        // The stair head stands in the middle of the roof: stand in front of it, on the middle line only when the roof has none
        const clear = core(b) * (Mabs(fx) + Mabs(fz)) + 1.75 * rs;
        for (const k of [.8, .6, .4]) if (off * k > clear && inRect(P, cx + fx * off * k, cz + fz * off * k, ux, uz, 4.8 * rs, 1.75 * rs, 0)) { stage(19, cx + fx * off * k, b.top, cz + fz * off * k, ry, rs, rs, rs); n19++; continue bld; }
        if (!core(b) && inRect(P, cx, cz, ux, uz, 4.8 * rs, 1.9 * rs, 1)) { stage(19, cx, b.top, cz, ry, rs, rs, rs); n19++; continue; }
      }
      if (h < 34 || vS < 14) continue;
      const s = clamp(vS * .058, .85, 2.1);
      const kind = ((hv * 3 | 0) + (h >= 65 ? 2 : 0)) % 3, put = (x, z, s) => stage(kind, x, b.top, z, yaw + (hv * 4 | 0) * 1.57, s, clamp(.85 + s * .2, .95, 1.22), s);
      // The room of the cooling towers sits to one side, so the stair head stuck out through its walls: stand beside it
      // where there is space, smaller if that is what fits
      if (kind === 1 && core(b)) {
        for (const k of [1, .85, .7, .55]) for (let i = 0; i < 4; i++) {
          const q = Mmax(.75, s * k), e = (i & 1) ^ (hv * 7 % 1 < .5) ? 1 : -1, ax = i < 2 ? ux : -uz, az = i < 2 ? uz : ux;
          const o = e * (core(b) * (Mabs(ux) + Mabs(uz)) + 4.9 * q), x = cx + ax * o, z = cz + az * o;
          if (inRect(P, x, z, ux, uz, 5 * q, 5 * q, 1)) { put(x, z, q); continue bld; }
        }
        continue; // no room beside it: the stair head alone
      }
      if (inRect(P, cx, cz, ux, uz, 5 * s, 5 * s, 1)) put(cx, cz, s);
    }

    // [BLDG-A48*A50] 빌드 단계 배치(chunks/bake.json 행, scripts/bake-props.mjs가 구움, 형식 .agent-shots/a48-format.md, 별도 파일):
    //   기존 배치를 다 끝낸 뒤 반경 400m 안 행만 put(기존 슬롯,장애물,결과 불변). 판정 코드는 빌드 스크립트에만, 런타임은 넣기만
    // 현재 위치 근처 타일만 순회한다. 멀리 이동한 뒤에도 검사할 행 수를 제한한다.
    // 가까운 순: 입면,도로변 소품도 bake 행이 되어 400m 안 행이 슬롯 상한(200, 현관 400)을 넘을 수 있음, 먼 행부터 빠지게
    if (over()) yield;
    // 거리는 한 번만 재서 정렬(같은 비교값, 안정 정렬이라 순서 같음)
    const bD = [];
    for (const tile of localTiles(px, pz)) for (const r of tile.rows) {
      if (globalThis.__koopNursery?.(r[1], r[3], .4)) continue; // its own front and yard: props-ext/nurseries.js
      const sign = r[0] === 7, mount = sign && guide.fit?.(r);
      const d = mount ? d2(mount.x, mount.z, px, pz) : d2(r[1], r[3], px, pz);
      if (d < 16e4) {
        // 삼성역 편지식 한 곳은 별도 기둥과 글자를 함께 낸다. 기존 문형 기둥과 충돌체를 겹치지 않는다.
        if (!mount) bD.push([d, r]);
        if (sign) gInfo.push({ x: r[1], y: r[2], z: r[3], yaw: r[4], sx: r[5] ?? 1, mount });
      }
    }
    bD.sort((a, b) => a[0] - b[0]);
    for (const e of bD) S.push(e[1]);
    streetBins(px, pz, S);
    if (over()) yield;
    let si = 0, community = false;
    for (const [sl, x, z, yaw, o = 0] of streams) {
      if (!(++si & 63) && over()) yield;
      if (d2(x, z, px, pz) > 302500 || !meshes[sl]) continue;
      if (sl >= 43) community = true;
      stage(sl, x, streamHeight(sl,x,z,yaw)+o, z, yaw);
    }
    // 행렬,장애물은 여러 프레임에 걸쳐 그림자 배열에 만들고, 바꿔 넣기는 한 프레임에 복사로(반쯤 놓인 모습 없음)
    yield 1;
    // Allocate only on the first visit to a supported site. Prepare the
    // geometry before publishing the next positions and collision grid.
    if (streetsChanged) { streets?.dispose(); streets = undefined; streetsChanged = false; }
    if (detailsChanged) { detail?.dispose(); detail = undefined; detailsChanged = false; }
    if (streets === undefined && S.some(row => row[0] < 43)) {
      streets = tex && (renderer?.extensions?.has('WEBGL_multi_draw') || renderer?.drawsLists)
        ? detailPage(scene, bm(), meshes, 0, 43, 2560, 'seoul-street-furniture', versions) : null;
      if (over()) yield;
    }
    if (community && detail === undefined) {
      detail = tex && (renderer?.extensions?.has('WEBGL_multi_draw') || renderer?.drawsLists)
        ? detailPage(scene, bm(), meshes, 43, 43 + meta.ck.length, 512, 'seoul-street-details', versions) : null;
      if (over()) yield;
    }
    shN.length = 0;
    const obS = [], biS = [];
    let k = 0;
    // The baked rows do not know every subway canopy: a planter or hydrant that would stand in its walls or on its stairs is left out.
    const exits = (scene.userData.mxSeoul?.() || []).filter(e => d2(e.x, e.z, px, pz) < 16e4);
    const inExit = (x, z) => exits.some(e => { const u = x - e.x, v = z - e.z, c = Mcos(e.yaw), n = Msin(e.yaw); return Mabs(u * c - v * n) < 1.85 && Mabs(u * n + v * c) < 3.05; });
    // first of all, so that fences and planters see where they stand now
    for (let j = 0; j < S.length; j++) {
      const [i, x, y, z, ...r] = S[j];
      if (!WIDE[meta.files[i]] || d2(x, z, px, pz) > 4e4) continue;
      for (let n = 0; n < 60 && coll.warmAt?.(x, z, 3) === false; n++) yield;
      const at = ontoPaving(i, x, y, z, r[0]);
      if (!at) S.splice(j--, 1); else if (at[0] !== x || at[1] !== z) S[j] = [i, at[0], settle(at[0], y, at[1]), at[1], ...r];
      if (over()) yield;
    }
    // What a fence must leave open: bus stops, bike stations, gates of subway exits. The crossings and side streets are in the road itself.
    const FENCE = 10, PLANTER = 24, open = line ? S.filter(a => a[0] === 13 || a[0] === 20) : [];
    const stops = line && globalThis.__game?.busStops?.stops || [], trees = line && streamer.boulevardTrees || [], L = line && globalThis.__game?.streetlights, lamps = L?.lamps || [];
    waits = 0; seenT = streamer.boulevardTrees; seenL = L?.version;
    // the posts of banner boards (public/props-ext/banner-boards.js) stand in the line of the planters: a planter steps aside like for a tree
    const posts = line && scene.userData.bannerBoards?.posts || []; seenB = !scene.userData.bannerBoards;
    line?.seen([stops.length, stops[0]?.x, stops.at(-1)?.z] + ',' + (scene.userData.mxSeoul?.() || []).length); // runs laid before the stops and exits came in are laid again
    // The drive of a fire station (public/traffic-ext/base-buildings.js) stays open for its engine.
    const gates = globalThis.__koopGates?.spots || [], drive = (x, z) => gates.some(g => d2(g.x, g.z, x, z) < g.r * g.r); seenG = globalThis.__koopGates?.version; seenM = scene.userData.marketFloorTurn;
    const free = (x, z) => !inExit(x, z) && !drive(x, z) && !globalThis.__marketFloor?.(x, z, 0) && !open.some(a => d2(x, z, a[1], a[3]) < 16) && !stops.some(s => d2(x, z, s.x, s.z) < 49);
    const goods = line ? S.filter(a => a[0] === 11 || a[0] === 22 || a[0] === 23 || a[0] === 26 || a[0] === 27) : [];
    const docksAt = open.filter(a => a[0] === 13), room = (x, z) => !goods.some(a => d2(x, z, a[1], a[3]) < 1.7) && !docksAt.some(a => d2(x, z, a[1], a[3]) < 12);
    for (const a of S) {
      if (!(++k & 3) && over()) yield; // an awning asks every wall of its tile (onShopWall): 64 of them took 46 ms
      let [i, x, y, z, ...r] = a;
      if (i !== FENCE && i !== 7 && drive(x, z)) continue;
      if (line && i === FENCE) {
        const run = line.fence(x, y, z, r[0], free);
        if (over()) yield;
        if (run) { for (const p of run) put(obS, biS, i, ...p); continue; }
      }
      if (line && i === PLANTER) {
        // Trees and lamps give way to whatever stands there first, so the planter waits until they are in and then keeps clear of them.
        const by = trees.length ? lamps.filter(t => d2(t.x, t.z, x, z) < 3600) : [];
        if (L && !by.length) { waits++; continue; }
        const at = line.planter(x, z, r[0], [...by, ...trees, ...posts].filter(t => d2(t.x, t.z, x, z) < 30), room);
        if (!at) continue;
        [x, z] = at;
      }
      // The rows for tree grates were baked without the trees: nine in ten lay on bare pavement (Gangnam, Jongno, Hongdae, Yeouido) and the
      // rest under a second grate. Every street tree brings its own (src/props/boulevard-grates.js).
      if (meta.files[i] === 'seoul-tree-grate') continue;
      // The rows hold 12,007 parcel lockers and 8,205 post boxes for Seoul. The city runs about 220 locker sites (안심택배함,
      // news.seoul.go.kr/welfare/archives/511589) and the whole country had 8,619 post boxes in 2022 (weekly.khan.co.kr/article/202310131106051),
      // so Seoul has about 1,600 by its share of the people. Which ones stay is an estimate, always the same ones.
      const share = SHARE[meta.files[i]];
      if (share && Mabs(Msin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 > share) continue;
      // a pair of street bins inside a recycling shed stood in its bins
      if (meta.files[i] === LITTER && S.some(b => meta.files[b[0]] === 'recycling-bins' && d2(b[1], b[3], x, z) < 9)) continue;
      if ((meta.files[i] === 'commercial-awning' || meta.files[i] === 'building-glass-canopy') && onShopWall(coll.byChunk?.get(`${Math.floor(x / 500)},${Math.floor(z / 500)}`), x, z)) continue;
      if (z > 699 && z < 840 && Mabs(x + 58.55 + (z - 701.5) * .0362) < 6.5) continue; // bare floor under Namdaemun's roof (underArcade in markets/namdaemun-line.js)
      if (globalThis.__marketFloor?.(x, z, 0)) continue; // a market lays out its own floor and fronts (markets/floor.js)
      const own = stands.has(i);
      if (own && inExit(x, z)) continue;
      if (KERBSIDE.has(meta.files[i])) {
        const at = offRoad(x, z, meta.files[i] === 'parcel-locker' ? .8 : .4, meta.files[i] === 'seoul-crosswalk-shade' || meta.files[i] === TOTEM);
        if (!at && meta.files[i] !== TOTEM) continue; // the sign of a subway exit is never left out
        if (at) [x, z] = at;
        put(obS, biS, i, x, settle(x, y, z), z, ...r);
        continue;
      }
      if (keep && meta.files[i] === STORE && d2(x, z, px, pz) < 4e4) {
        for (let n = 0; n < 60 && coll.warmAt(x, z, 3) === false; n++) yield;
        if (crowded(x, z, r[0])) r = [r[0], r[1] ?? 1, ...TIDY];
      }
      if (keep && meta.files[i] === VENT && d2(x, z, px, pz) < 4e4) {
        for (let n = 0; n < 60 && coll.warmAt(x, z, 3) === false; n++) yield;
        [x, z] = besideStrip(i, x, y, z, r[0]);
        put(obS, biS, i, x, settle(x, y, z), z, ...r);
        continue;
      }
      put(obS, biS, i, x, own ? settle(x, y, z) : y, z, ...r);
    }
    yield 1;
    nearCount = -1;
    obstacles.length = 0; for (const o of obS) obstacles.push(o);
    bInfo.length = 0;
    // One kind at a time, each with its new bounds, in 4 ms pieces: all of them at once took 57 ms in one frame on a slow computer.
    const bound = new Set();
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i]; if (!m) continue;
      if (placeBatch(m, i) && !m.streetBatch) { m.computeBoundingSphere(); bound.add(m); }
      if (over()) yield;
    }
    detail?.sync();
    if (over()) yield;
    streets?.sync();
    // Those the pages stopped drawing are drawn by themselves again and need their bounds too.
    for (const m of meshes) if (m?.count && !m.streetBatch && !bound.has(m)) m.computeBoundingSphere();
    guide.update(gInfo.splice(0), obstacles); obstacles._v = (obstacles._v | 0) + 1;
    lastX = px; lastZ = pz;
    const bi = biS, sn = sNames.slice();
    yield 1; roofBb.update(bi, sn);
    yield 1; aptN.update(px, pz);
    yield 1; twN.update(px, pz);
  }
  const rebuild = (px, pz, sync) => { gen = rebuildGen(px, pz); step(sync); };
  function step(sync) {
    sliceT = performance.now();
    while (gen) { const r = gen.next(); if (r.done) { gen = null; break; } if (!sync && performance.now() - sliceT >= (globalThis.__koopWork?.extra || 0)) break; } // a step per frame, more behind the loading screen
  }

  return {
    readyPromise,
    below(P) { if (!disposed) scene.userData?.nearby?.below(P); },
    get busy() { return !!catalogRequest + loading.size + pending.size + (ready && lastC < 0 && !isLowSpec?.()) + !!gen + !!twN.busy; }, // 타일과 배치, 표지판 작업까지 대기
    update(dt, p, tod) {
      if (disposed || !p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return;
      const sdt = Number.isFinite(dt) && dt > 0 ? Mmin(dt, .25) : 0;
      scene.userData?.nearby?.step(sdt, p);
      stallLights(sdt, p);
      updateTiles(p);
      if (!ready) {
        if (performance.now() >= catalogRetry) {
          catalogRetry = Infinity;
          initialize().catch(error => { if (!disposed) console.warn('[rooftop props] setup failed', error); });
        }
        return;
      }
      const low = isLowSpec?.();
      if (low) {
        gen = null; lastC = -1; dtSum = 9;
        nearbySeats(p.x,p.z);
      } else {
        const c = streamer.committedCount;
        dtSum += sdt;
        // [BLDG-B] the spot and stop count (two whole-scene name searches and a walk over every chunk group) runs every 0.75 s, not every
        // frame (dtSum only resets on a rebuild, so it stayed past 0.75 between rebuilds; perf check 1212: about 5 % of the world step).
        // A change is seen within 0.75 s; a rebuild for new chunks or a move counts first, so lastA is current
        let av = lastA; avT += sdt;
        const moved = Mhypot(p.x - lastX, p.z - lastZ), mv = moved > 140;
        // A teleport changes both visible props and their collision grid.
        // Start the destination batch now, but let an active batch finish.
        const due = dtSum > .75 || (moved > 550 && !gen);
        if (due && (avT > .75 || c != lastC || mv)) { avT = 0; let sgN = 0; for (const g of streamer.root?.children || []) for (const o of g.children) o.userData.spots && sgN++; av = sgN * 7 + (scene.getObjectByName('bus-stops')?.count || 0) + (scene.getObjectByName('seoul-metro-network') ? 1000 : 0); }
        if (due && (c != lastC || av != lastA || mv || seenG !== globalThis.__koopGates?.version || seenM !== scene.userData.marketFloorTurn || seenB && scene.userData.bannerBoards || waits && (streamer.boulevardTrees !== seenT || globalThis.__game?.streetlights?.version !== seenL))) {
          lastC = c; lastA = av; dtSum = 0; rebuild(p.x, p.z, lastX > 1e8 || !globalThis.requestAnimationFrame);
        } else if (gen) step(!globalThis.requestAnimationFrame);
      }
      uN.value = Math.max(tod == 'night' ? 1 : tod == 'sunset' ? .65 : 0, globalThis.__game?.env?.dark || 0);
      // 횡단보도 그늘막은 폭염 대책 기간(서울시 5월 중순~9월)에만 펴고 나머지 철엔 덮개를 씌워 묶어 둠(fold, 모형은 추정). __game.month(1~12)로 고정 가능
      // 철 안이어도 센 바람(실황 풍속 SHADE_WIND m/s 이상, 또는 고른 폭풍)이면 접음 (스마트 그늘막은 바람 따라 저절로 접힘, 기준 풍속은 추정)
      const G = globalThis.__game, W = G?.weather, gm = G?.month ?? new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1, shI = meta.files.indexOf('seoul-crosswalk-shade');
      const shOpen = shadeOn(gm) && !shadeWindy(W);
      // Keep the previous view while the full batch is rebuilding.
      const lite = nearCount >= 0;
      meshes.forEach((m, i) => m && (m.visible = (m.count > 0 || (i === 7 && guide.mounted)) && (lite ? bench(i) : (i != shI || shOpen) && !m.streetBatch)));
      fold?.show(!lite && !shOpen && !!meshes[shI]?.count);
      docks?.update(p.x, p.z, !lite && meshes[13]?.count > 0);
      if (ready) runFountains(p, !lite);
      detail?.show(!lite);
      streets?.show(!lite);
      coll.streetTops = __lib.streetTops;
      coll.propObstacles = lite && !obstacles.length ? null : obstacles;
    },
    dispose() {
      if (disposed) return;
      disposed = 1; ready = 0; gen = null;
      for (const request of loading) request.abort();
      loading.clear(); retries.clear();
      catalogRequest?.abort();
      catalogRequest = null;
      for (const [key, request] of pending) cancel(key, request);
      tiles.clear(); failures.clear(); index?.clear();
      if (stallSource && scene.userData.myeongdongStalls === stallSource) delete scene.userData.myeongdongStalls;
      stallSource = null;
      if (coll.propObstacles == obstacles) coll.propObstacles = null;
      obstacles.length = 0; obstacles._v = (obstacles._v | 0) + 1; shM.length = 0; shN.length = 0; seats.length = 0; sNames.length = 0; gInfo.length = 0; bInfo.length = 0;
      detail?.dispose();
      streets?.dispose();
      for (const a of attached) a.dispose();
      fold?.dispose();
      meshes.forEach((m, i) => m && (scene.remove(m), m.geometry.dispose(), m.dispose(), meshes[i] = null));
      guide.dispose(); roofBb.dispose(); aptN.dispose(); brN.dispose(); twN.dispose();
      docks?.dispose();
      water?.dispose?.();
      mat.dispose(); bmat?.dispose();
    },
  };
}
return { createRooftopProps };
}
