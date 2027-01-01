// KO-OP original recipes for the shared restaurant interiors, in mm. These are
// examples for the simulation, not a survey of a shop's serving sizes or menu.
// node scripts/bake-restaurant-plates.mjs, then refresh the watermark registry.
import { writeFileSync } from 'node:fs';
import { watermarkGlbBuffer } from './lib/glb-watermark.mjs';

// One primitive per dish, no texture or hidden undersides. Positive Z points
// away from the diner. Colour at each rim bakes the darker contact edge.
const { cos, sin, PI } = Math;
const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
let pos, col, idx;
function point(x, y, z, tint) {
  pos.push(x / 1000, y / 1000, z / 1000);
  for (let i = 0; i < 6; i += 2) {
    const v = parseInt(tint.slice(i, i + 2), 16) / 255;
    col.push(Math.round(255 * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)));
  }
  col.push(255);
  return pos.length / 3 - 1;
}
function bridge(a, b) {
  a.forEach((v, i) => { const j = (i + 1) % a.length; idx.push(v, a[j], b[j], v, b[j], b[i]); });
}
function lid(a) { for (let i = 2; i < a.length; i++) idx.push(a[0], a[i - 1], a[i]); }
function wheel(x, z, n, rings, cap = true) {
  let last;
  for (const [y, rx, c, rz = rx] of rings) {
    const pts = seq(n, i => point(x + cos(2 * PI * i / n) * rx, y, z - sin(2 * PI * i / n) * rz, c));
    if (last) bridge(last, pts);
    last = pts;
  }
  if (cap) lid(last);
}
function slab(x, z, w, d, cut, rings, cap = true) {
  w /= 2; d /= 2;
  const path = cut ? [[w,d-cut],[w,-d+cut],[w-cut,-d],[-w+cut,-d],[-w,-d+cut],[-w,d-cut],[-w+cut,d],[w-cut,d]] : [[w,d],[w,-d],[-w,-d],[-w,d]];
  let last;
  for (const [y, c, k = 1] of rings) {
    const pts = path.map(([u, v]) => point(x + u * k, y, z + v * k, c));
    if (last) bridge(last, pts);
    last = pts;
  }
  if (cap) lid(last);
}
function piece(x, z, a, draw) {
  const start = pos.length;
  draw();
  for (let i = start; i < pos.length; i += 3) {
    const u = pos[i], v = pos[i + 2];
    pos[i] = u * cos(a) + v * sin(a) + x / 1000;
    pos[i + 2] = v * cos(a) - u * sin(a) + z / 1000;
  }
}
function patch(x, z, a, y, w, d, c) {
  piece(x, z, a, () => slab(0, 0, w, d, 0, [[y, c]]));
}
function porcelain() {
  wheel(0, 0, 13, [[0,85,'775d47'],[14,137,'d8dad5'],[17,131,'fffdf3'],[7,106,'f2eada']]);
}
function lacquer() {
  slab(0, 0, 294, 228, 17, [[0,'25151a',.91],[14,'6e4834'],[16,'d99854',.975],[9,'302830',.92]]);
}
function waffle() {
  porcelain();
  piece(-9, 0, -.25, () => {
    slab(0, 0, 149, 149, 11, [[7,'864321',.95],[22,'b5662c']]);
    for (const a of [0, PI / 2]) piece(0, 0, a, () => {
      for (const u of [-64,-32,0,32,64]) slab(u, 0, 11, 143, 0, [[22,'ab592b'],[29 + a,'ffbc50',.78]]);
    });
  });
  wheel(39, 45, 7, [[27,25,'e9bb78'],[39,32,'ffeaba'],[58,22,'fff8df'],[69,4,'fff9ed']]);
  wheel(54, 39, 6, [[52,13,'8c2620'],[69,9,'eb342d']]);
  patch(54, 41, .5, 69.5, 10, 4, 'ffa585');
}
function mandu() {
  // Bamboo steamer, pleated crescent folds and a dipping saucer.
  wheel(-24, 0, 12, [[0,98,'744126'],[9,102,'b67539'],[42,102,'e7ad65'],[42,95,'ffe0a1'],[12,95,'a16633']]);
  for (let i = 0; i < 5; i++) {
    const t = i * 2 * PI / 5;
    piece(-24 + sin(t) * 61, cos(t) * 61, t, () => {
      const start = idx.length, base = [[-31,7],[-27,-8],[0,-22],[27,-8],[31,7],[0,16]];
      const a = base.map(([x,z]) => point(x, 12, z, 'bea16e'));
      const b = base.map(([x,z]) => point(x, 40 - Math.abs(x) * .35, z * .85, 'fff2cd'));
      bridge(a,b);
      const ridge = seq(5, k => point(k * 12 - 24, 54 - Math.abs(k - 2) * 7, (k % 2) * 8 - 9, k % 2 ? 'ddb375' : 'fff9e6'));
      const [p,q,r,s,t] = ridge;
      idx.push(b[0],b[1],p, p,b[1],q, q,b[1],b[2], q,b[2],r, r,b[2],s, s,b[2],b[3], s,b[3],t, t,b[3],b[4], b[5],b[0],p, b[5],p,q, b[5],q,r, b[5],r,s, b[5],s,t, b[5],t,b[4]);
      for (let k = start; k < idx.length; k += 3) [idx[k],idx[k + 1]] = [idx[k + 1],idx[k]];
    });
  }
  wheel(111, -16, 8, [[0,21,'3f3836'],[24,32,'c7d9d5'],[23,28,'491818']]);
  patch(110, -17, .2, 24, 13, 4, 'd65820');
}
function sushi() {
  lacquer();
  for (const z of [-37, 45]) for (const x of [-84, 0, 84]) piece(x, z + x * .043, -.23 + x * .0006, () => {
    wheel(0, 0, 6, [[9, 32,'cfa981',18],[34,34,'fffbe8',21]], false);
    const fish = z > 0 ? (x < 0 ? 'da5753' : 'cc4444') : (x > 0 ? 'ed6838' : 'ff8441');
    // Drape the two ends over the rice.
    const start = pos.length;
    wheel(0, 0, 6, [[33,38,'a44130',22],[44,34,fish,21]]);
    for (let k = start; k < pos.length; k += 3) if (Math.abs(pos[k]) > .03) pos[k + 1] -= .008;
    if (z < 0) for (const u of [-11, 1, 11]) patch(u, 0, .4, 44.7, 3, 30, 'ffddb4');
    else patch(3, 8, -.08, 44.7, 25, 2.5, 'ff9691');
  });
  wheel(-98, -78, 6, [[9,12,'507231'],[24,5,'c6d665']]);
  patch(-65,-79,.2,10,25,12,'fcad86');
}
function rice() {
  lacquer();
  wheel(-64, -30, 9, [[9,45,'180f10'],[58,62,'473537'],[58,56,'d75524']]);
  for (const [x,z,a] of [[48,-10,.2],[77,-40,-.5],[40,-56,.3]]) patch(-x,z,-a,59,26,16,'fed694');
  for (const [x,z,a] of [[67,-21,-.6],[94,-29,.2]]) patch(-x,z,-a,60,19,7,'649437');
  wheel(66, -36, 9, [[9,40,'6b777e'],[57,52,'d3e3ec'],[61,49,'fff5dd'],[71,31,'fffffa']]);
  for (const [x,c,t] of [[-86,'972e22','ff652e'],[0,'26613d','9fc349'],[86,'ca7321','ffde58']]) {
    wheel(x, 65, 7, [[9,24,'ae9c8d'],[29,35,'fff9e7'],[29,30,c]]);
    patch(x-3,64,x*.01,30,30,12,t);
    patch(x+5,69,x*.03,31,21,7,t);
  }
}
function noodle() {
  wheel(0, 0, 14, [[0,66,'24344c'],[55,113,'8ca9b9'],[83,124,'fff5dd'],[84,118,'175976'],[75,114,'bf6731']]);
  for (let i = 0; i < 7; i++) piece(-12, i * 10 - 37, -.3, () => {
    let last;
    for (let k = 0; k <= 7; k++) {
      const x = (k - 3.5) * 23, z = sin(k * 2 + i * .8) * 4;
      const b = [point(x,76,z-3,'ffe39a'),point(x,78,z+3,'ffd278')];
      if (last) idx.push(last[0],last[1],b[1],last[0],b[1],b[0]);
      last = b;
    }
  });
  wheel(43, 34, 10, [[75,30,'bd8949',38],[88,29,'fff7d9',35]]);
  wheel(48, 30, 8, [[89,17,'ffac22']]);
  for (const [x,z,a] of [[-68,21,1],[-46,44,-.5],[-50,16,.2],[-35,51,-.8],[-40,24,.2],[-76,33,-.8]]) patch(x,z,a,81+x*.01,38,10,x%4?'9bc543':'45803a');
}
function roll() {
  slab(0, 0, 294, 228, 17, [[0,'23161d',.91],[15,'8e6245'],[9,'302830',.93]]);
  for (const x of [-83, 0, 83]) for (const z of [-42, 42]) {
    wheel(x,z,7,[[9,31,'1a1720'],[32,33,'172832'],[32,28,'faf5d7']]);
    piece(x,z,x * .04 + z * .09, () => {
      patch(-6, -7, -.15, 32.5, 12, 13, 'eb7226');
      patch(8, 0, -.08, 33, 13, 27, 'ffc428');
      lid([point(-16,33,9,'519147'),point(1,33,15,'519147'),point(0,33,1,'519147')]);
    });
  }
}
function burger() {
  slab(0, 0, 284, 202, 25, [[0,'612827',.92],[12,'cf2f31'],[7,'fff3d5',.94]]);
  wheel(-34,0,10,[[7,53,'995326'],[23,63,'e79c38'],[30,68,'5e842c'],[35,64,'453127'],[56,64,'864226']],false);
  slab(-34,0,115,115,0,[[56,'ff991b'],[59,'ffd242']]);
  wheel(-34,0,10,[[59,65,'cc3414'],[67,62,'f6a834'],[88,56,'d77a19'],[100,32,'ffb73f']]);
  for (let i = 0; i < 9; i++) patch(-34 + 24 * sin(i * 2.4), 24 * cos(i * 2.4), i, 101, 7, 3, 'fff2b7');
  for (let i = 0; i < 6; i++) piece(48 + (i % 3) * 15, (i % 2) * 22 - 11, i < 3 ? .16 : -.26, () => {
    const y = i < 3 ? 7 : 20;
    slab(0,0,13,105-i*3,0,[[y,'d58223'],[y+13,'ffcb59']]);
  });
}
function pizza() {
  porcelain();
  wheel(0,0,14,[[7,96,'944122'],[14,112,'ad5024'],[25,104,'efaa33'],[23,92,'f67524']]);
  for (let i = 0; i < 8; i++) piece(0, 0, i * PI / 4, () => {
    patch(0,45,0,26,3,88,'893624');
    patch(16,54,1+i*.12,27,42,6,i%2?'9dba3c':'ffcf69');
    wheel(25,64,7,[[28,14,'cf4321']]);
  });
}
function grill() {
  lacquer();
  for (let i = 0; i < 6; i++) piece((i%3-1)*55-23,(i<3? -48:24) + i * 4,.21,() => {
    wheel(0,0,7,[[9,24,'772d17',30],[26,22,'e5a169',29]]);
    for (const u of [-17,0,17]) patch(0,u,-.18,27,40,5,'a9481b');
    patch(-15,1,.08,28,5,46,'ffd699');
  });
  wheel(94,-39,8,[[9,24,'824632'],[32,34,'fdf7e5'],[31,28,'b73f29']]);
  for (let i = 0; i < 3; i++) piece(91, 23 + i*17,1-i,() => {
    wheel(0,0,6,[[10+i,21,'91b436',37]]);
    patch(0,0,0,11+i,3,49,'d0dd76');
  });
}

function bake(pack, dishes) {
  const chunks = [], json = { asset: {version:'2.0',generator:'KO-OP'}, scene:0, scenes:[{nodes:[]}], nodes:[], meshes:[], accessors:[], bufferViews:[] };
  let offset = 0;
  function add(data, type, size, componentType, extra = {}) {
    const bytes = Buffer.from(data.buffer), i = json.bufferViews.length;
    json.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:size === 1 ? 34963 : 34962});
    json.accessors.push({bufferView:i,componentType,count:data.length / size,type,...extra});
    chunks.push(bytes, Buffer.alloc(-bytes.length & 3));
    offset += bytes.length + (-bytes.length & 3);
    return i;
  }
  dishes.forEach((draw, i) => {
    pos = []; col = []; idx = [];
    draw();
    const points = new Float32Array(pos);
    const ext = f => seq(3, k => f(...points.filter((_,i) => i % 3 === k)));
    const POSITION = add(points,'VEC3',3,5126,{min:ext(Math.min),max:ext(Math.max)});
    const COLOR_0 = add(new Uint8Array(col),'VEC4',4,5121,{normalized:true});
    const indices = add(new Uint16Array(idx),'SCALAR',1,5123);
    json.meshes.push({name:draw.name, primitives:[{attributes:{POSITION,COLOR_0},indices}]});
    // Space the three examples apart when previewing the file as a whole.
    json.nodes.push({mesh:i,translation:[(i - 1) * .33,0,0]});
    json.scenes[0].nodes.push(i);
    console.log(draw.name, idx.length / 3, 'triangles');
  });
  json.buffers = [{byteLength:offset}];
  const desc = Buffer.from(JSON.stringify(json));
  const body = Buffer.concat([desc,Buffer.alloc(-desc.length & 3,32)]);
  const header = Buffer.from(new Uint32Array([0x46546c67,2,28+body.length+offset,body.length,0x4e4f534a]).buffer);
  const raw = Buffer.concat([header,body,Buffer.from(new Uint32Array([offset,0x004e4942]).buffer),...chunks]);
  const file = 'models/plates-' + pack + '.glb';
  writeFileSync(new URL('../public/' + file, import.meta.url), watermarkGlbBuffer(raw, file).buffer);
}
bake('special', [waffle,mandu,sushi]);
bake('counter', [rice,noodle,roll]);
bake('grill', [burger,pizza,grill]);
