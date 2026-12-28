// Ulsan Exhibition and Convention Center. The OSM outline and the loading
// side of the hall are the existing model. See the Blender source for views.
// node scripts/gen-ulsan-details.mjs civic-ulsan-ueco
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {surface,slab,ribbon,edge,GLOW} from '../leveled-kit.mjs';
import {ringWall,prism} from './shared.mjs';
import {signText} from '../hangul-mesh.mjs';
import {U,lowerFloor,uecoLayout} from './ueco-walk.mjs';

const WHITE = 0xd6d6d2, PANEL = 0xb9bec1, PANEL2 = 0xa3aaae, GL = 0x4c6c80, GL2 = 0x5d7f93, FRAME = 0xb5bcc0, STONE = 0x99958b, DECK = 0xaaa79e, DARK = 0x454c52, ROOF = 0xc3c7c8, SEAM = 0xaeb4b7;
// u runs along the front to the south east, v to the back (south west).
const V = [-U[1],U[0]], at = (u, v) => [U[0] * u + V[0] * v, U[1] * u + V[1] * v];
const P = (u, y, v) => { const [x, z] = at(u, v); return [x, y, z]; };
const box = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const lerp = (a, b, t) => a + (b - a) * t;
// Roof: low over the hall end, sweeping up to the pointed west end, front lip raised.
const originalRoof = (u, v) => { const t = Math.min(1, Math.max(0, (u + 131) / 212)), a = 17.6 + 8.2 * (1 - t) ** 2.1 + 1.1 * Math.sin(t * 9.4); return a + 2.2 * Math.max(0, (-v - 22) / 40) ** 1.4 - 1.6 * Math.max(0, v / 33); };
const west = v => lerp(-105.1, -130.9, Math.min(1, (v + 54.4) / 79.8));
const roof = (u,v) => {
  const lip = 18.55+.157*Math.max(0,Math.abs(u+8)-14);
  const ease = Math.min(1,Math.max(0,(-v-38)/25));
  return originalRoof(u,v)-ease*Math.max(0,originalRoof(u,-63)-lip);
};

function approach({b,d},rim) {
  const scratch = mkdtempSync(join(tmpdir(),'ueco-'));
  try {
    const py = fileURLToPath(new URL('../../blender/gen_hero_civic_ulsan_ueco.py',import.meta.url));
    const result = join(scratch,'gallery.json');
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',py,'--',result,JSON.stringify({...uecoLayout,rim})],{stdio:'inherit'});
    const [outer,fine] = JSON.parse(readFileSync(result));
    for (const [mesh,faces] of [[b,outer],[d,fine]]) for (const [bucket,colour,p,q,r] of faces)
      mesh.pushTri(bucket,P(...p),P(...q),P(...r),colour);
  } finally {
    rmSync(scratch,{recursive:true,force:true});
  }
  // The only text is the public facility name visible in the tourism photo.
  // Viewers face south-west from the road, so right is negative u.
  const sign = (u,y,z) => P(-8-u,y,-63.45-z);
  signText(b,sign,'울산전시컨벤션센터',0,19.05,1.91,{d:0,hex:0x343e45,w:.134,gap:.25});
  signText(b,sign,'울산전시컨벤션센터',0,19.09,1.91,{d:.11,hex:0x5c6d79,w:.116,gap:.25,bucket:GLOW});
}

export function ueco(L) {
  L.everyDevice=true;
  const { b, d } = L;
  const plan = [[-105.1, -54.4], [80.1, -54.4], [81.7, 33], [-123.4, 33], [-130.9, 25.4]].map(p => at(...p));
  // Keep the footings below the sloping terrain. Only the north-west
  // corner needs the full return. The service yard is much higher.
  const toe = [-20.75,-6.5,-6.5,-6.5,-6.5];
  plan.forEach(([x,z],i) => {
    const j=(i+1)%plan.length, [u,v]=plan[j];
    b.pushQuad(0,[x,toe[i],z],[x,.2,z],[u,.2,v],[u,toe[j],v],STONE);
  });
  // Existing west glass, service walls and roof equipment.
  const sky = (e, u0, v0, u1, v1, n, wall) => { for (let k = 0; k < n; k++) { const a = k / n, c = (k + 1) / n, ya = roof(lerp(u0, u1, a), lerp(v0, v1, a)) - .7, yc = roof(lerp(u0, u1, c), lerp(v0, v1, c)) - .7; wall(e.len * a, e.len * c, ya, yc, k); } };
  const sheet = (e, s, t, y0, ya, yc, o, hex, to = b) => to.pushQuad(0, e.p(s, y0, o), e.p(s, ya, o), e.p(t, yc, o), e.p(t, y0, o), hex);
  const W = edge(at(-105.1, -54.4), at(-130.9, 25.4), -1);
  sky(W, -105.1, -54.4, -130.9, 25.4, 14, (s, t, ya, yc, k) => {
    sheet(W, s, t, .2, ya, yc, 0, k % 2 ? GL : GL2); W.bar(b, s, s + .35, .2, Math.min(ya, yc), 0, .7, WHITE); if (k % 4 === 1) W.quad(b, s + .5, t - .2, 6.7, 7.05, .04, 0xe9e2cc, GLOW);
    for (const y of [3.2, 8.7, 14.6, 17.6, 20.6]) if (y < Math.min(ya, yc) - .5) ribbon(d, [W.p(s, y, .06), W.p(t, y, .06)], .08, FRAME);
  });
  for (let k = 0; k < 9; k++) {
    const s = 2 + k * 9;
    W.bar(b, s - 1.2, s - .7, lerp(toe[0],toe[4],(s-1.2)/W.len), .2, 0, .35, DECK);
    if (k < 7) W.quad(b, s + .4, s + 6.6, -4.6, -2, .05, DARK);
  }
  for (const y of [5.4, 11.9]) W.bar(b, 0, W.len, y, y + .9, 0, .5, WHITE);
  { const e = edge(at(-130.9, 25.4), at(-123.4, 33), -1); sky(e, -130.9, 25.4, -123.4, 33, 1, (s, t, ya, yc) => sheet(e, s, t, .2, ya, yc, 0, PANEL)); }
  // Back and hall end: ribbed metal with loading doors and glazed stairs.
  for (const [p, q, o, n] of [[[-123.4, 33], [81.7, 33], -1, 27], [[80.1, -54.4], [81.7, 33], 1, 12]]) {
    const e = edge(at(...p), at(...q), o), w = e.len / n;
    sky(e, ...p, ...q, n, (s, t, ya, yc, k) => {
      const stair = k % 9 === 4;
      sheet(e, s, t, 1.4, ya, yc, 0, stair ? GL : k % 2 ? PANEL : 0xafb5b9); e.quad(b, s, t, .2, 1.4, .06, STONE); e.bar(b, s - .18 * !!k, s + .18, .2, ya, 0, .32, stair ? WHITE : PANEL2);
      if (stair) for (const y of [4.6, 9.2, 13.8]) e.bar(b, s, t, y, y + .5, 0, .2, WHITE);
      else {
        for (const y of [4.9, 8.4, 11.9]) ribbon(d, [e.p(s, y, .03), e.p(t, y, .03)], .07, PANEL2);
        if (n === 12 ? k > 1 && k < 10 : k > 13) { e.quad(b, s + 1.3, t - 1.3, .2, 4.7, .1, 0x7d868b); e.bar(b, s + .9, t - .9, 4.7, 5, 0, 1.6, WHITE); for (const y of [1.3, 2.4, 3.5]) ribbon(d, [e.p(s + 1.3, y, .13), e.p(t - 1.3, y, .13)], .06, DARK); }
        else if (k < 13) for (const y of [2, 7, 12]) { e.quad(b, s + .8, t - .8, y, y + 1.9, .06, GL); e.bar(d, s + .7, t - .7, y - .14, y, 0, .2, WHITE); ribbon(d, [e.p((s + t) / 2, y, .1), e.p((s + t) / 2, y + 1.9, .1)], .09, FRAME, { across: [e.dx, 0, e.dz] }); }
      }
    });
  }
  // Roof skin, soffit and edge.
  const vv = v => lerp(-63, 35, v), uw = v => west(Math.max(-54.4, v)) - (v < -40 ? 5 + (-40 - v) * .12 : 3.6), ru = (u, v) => lerp(uw(v), 84, u);
  surface(b, (s, t) => { const v = vv(1 - t), u = ru(s, v); return P(u, roof(u, v), v); }, 26, 8, ROOF);
  surface(b, (s, t) => { const v = lerp(-63, -53, t), u = ru(s, v); return P(u, roof(u, v) - .9, v); }, 26, 1, WHITE);
  for (const [n, f] of [[26, t => { const u = ru(t, -63); return [u, -63]; }], [26, t => [ru(t, 35), 35]], [10, t => { const v = vv(t); return [uw(v), v]; }], [8, t => [84, vv(t)]]])
    for (let k = 0; k < n; k++) { const p = f(k / n), q = f((k + 1) / n); b.pushQuad(0, P(p[0], roof(...p) - .95, p[1]), P(p[0], roof(...p) + .25, p[1]), P(q[0], roof(...q) + .25, q[1]), P(q[0], roof(...q) - .95, q[1]), WHITE); }
  for (let k = 0; k < 10; k++) { const v = lerp(-60, 32, k / 10), w = lerp(-60, 32, (k + 1) / 10); b.pushQuad(0, P(uw(v), roof(uw(v), v) - .9, v), P(west(Math.max(v, -54)), roof(west(v), v) - .9, v), P(west(Math.max(w, -54)), roof(west(w), w) - .9, w), P(uw(w), roof(uw(w), w) - .9, w), WHITE); }
  for (let k = 1; k < 42; k++) { const at0 = k / 42, pts = Array.from({ length: 9 }, (_, i) => { const v = vv(i / 8), u = ru(at0, v); return P(u, roof(u, v) + .1, v); }); ribbon(k % 3 ? d : b, pts, .22, SEAM); }
  // Roof lights over the hall and plant screens.
  for (let k = 0; k < 6; k++) { const u = -14 + k * 16; for (const [v0, v1] of [[-30, -4], [2, 26]]) { const y = v => roof(u, v); for (const s of [-1.6, 1.6]) b.pushQuad(0, P(u + s, y(v0), v0), P(u, y(v0) + 1.3, v0), P(u, y(v1) + 1.3, v1), P(u + s, y(v1), v1), s < 0 ? 0x708d9d : WHITE); for (const v of [v0, v1]) b.pushTri(0, P(u - 1.6, y(v), v), P(u, y(v) + 1.3, v), P(u + 1.6, y(v), v), WHITE); } }
  for (const [u0, u1, v0, v1] of [[-92, -66, 2, 22], [-56, -36, 6, 22]]) { const y = roof(u0, 10); ringWall(b, box(u0, u1, v0, v1), 16, y + 1.8, PANEL2); slab(b, box(u0 + .1, u1 - .1, v0 + .1, v1 - .1), y + .7, DARK); for (let k = 0; k < 4; k++) prism(d, box(u0 + 2 + k * 4.6, u0 + 5 + k * 4.6, v0 + 5, v0 + 9), y + .7, y + 1.7, FRAME); }
  const rim = Array.from({length:27},(_,i) => {
    const u = ru(i/26,-63);
    return [u,roof(u,-63)];
  });
  approach(L,rim);
  // Export both detail levels in the same frame, including the lamps.
  for (const layer of [b,d]) for (const {pos} of layer.buckets)
    for (let i=1;i<pos.length;i+=3) pos[i]-=lowerFloor;
}
