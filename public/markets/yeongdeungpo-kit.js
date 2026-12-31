// Puts shapes into the one mesh of Yeongdeungpo market and paints them. Every corner has a place, a normal, a colour (as in a picture, not linear), a surface
//   (fourth byte of the colour, KIND below) and two numbers: metres on the face, or a place on the letter sheet. All patterns are drawn by the shader, so
//   nothing gets blurred from close by and there is no picture but the letters (one byte a pixel, distance to the edge of the letter).
const { sin, cos, PI, hypot, min, max, floor } = Math;
export const KIND = { matte: 0, metal: 1, slats: 2, foam: 3, cloth: 4, pane: 5, louvre: 6, film: 7, bulb: 8, lamp: 9, ink: 10, lit: 11, gloss: 12, wet: 13, tiles: 14, steam: 15, glow: 16, shutter: 17, asphalt: 18, brick: 19, shelves: 20, grain: 21, lattice: 22, brush: 23 };
/** seen only while the market is open, or only while it is closed */
export const OPEN = 64, SHUT = 128;
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255], q8 = v => max(-127, min(127, Math.round(v * 127))), enc = m => max(0, min(65535, Math.round((m + 32) / 64 * 65535)));

export function writer(cap = 122000, tris = 110000) {
  const P = new Int16Array(cap * 4), N = new Int8Array(cap * 4), C = new Uint8Array(cap * 4), U = new Uint16Array(cap * 2), I = new Uint32Array(tris * 3); let n = 0, k = 0, flag = 0, fine = 0, A = [0, 0, 0], F = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; const stack = [];
  const mul = (x, y, z, w) => [F[0] * x + F[3] * y + F[6] * z + w * F[9], F[1] * x + F[4] * y + F[7] * z + w * F[10], F[2] * x + F[5] * y + F[8] * z + w * F[11]];
  const S = {
    P, N, C, U, I, get verts() { return n; }, get index() { return k; }, reset(v, i) { n = v; k = i; return S; },
    /** Places are kept in 16 bits: steps of 4 mm over the whole market, or of 1 mm within 32 m of the anchor a for what the player sees from close by */
    near(on, a) { fine = on ? 127 : 0; if (a) A = a; return S; }, get anchor() { return A; },
    where: i => [0, 1, 2].map(j => N[i * 4 + 3] ? A[j] + P[i * 4 + j] / 32767 * 32 : P[i * 4 + j] / 32767 * 128),
    /** what follows is seen always (0), OPEN or SHUT */
    when(f) { flag = f; return S; },
    /** frame: a place in the world and turns (yaw, then rx, then rz) */
    at(x, y, z, yaw = 0) { const c = cos(yaw), s = sin(yaw); F = [c, 0, -s, 0, 1, 0, s, 0, c, x, y, z]; stack.length = 0; return S; },
    push(x, y, z, yaw = 0, rx = 0, rz = 0, k = 1) { stack.push(F); const cy = cos(yaw), sy = sin(yaw), cx = cos(rx), sx = sin(rx), cz = cos(rz), sz = sin(rz);
      // Ry * Rx * Rz, columns
      const a = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz], b = [-cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz], c = [sy * cx, -sx, cy * cx], o = mul(x, y, z, 1), t = v => mul(v[0] * k, v[1] * k, v[2] * k, 0); F = [...t(a), ...t(b), ...t(c), ...o]; return S; },
    pop() { F = stack.pop(); return S; },
    v(x, y, z, nx, ny, nz, col, kind, u = 0, w = 0, sheet = false) {
      if (n >= cap) return n - 1; const p = mul(x, y, z, 1), m = mul(nx, ny, nz, 0), l = hypot(...m) || 1, c = typeof col === 'number' ? rgb(col) : col;
      if (fine) for (let i = 0; i < 3; i++) P[n * 4 + i] = Math.round((p[i] - A[i]) / 32 * 32767); else for (let i = 0; i < 3; i++) P[n * 4 + i] = Math.round(p[i] / 128 * 32767); N[n * 4 + 3] = fine; N[n * 4] = q8(m[0] / l); N[n * 4 + 1] = q8(m[1] / l); N[n * 4 + 2] = q8(m[2] / l); C[n * 4] = c[0]; C[n * 4 + 1] = c[1]; C[n * 4 + 2] = c[2]; C[n * 4 + 3] = kind + flag;
      U[n * 2] = sheet ? Math.round(u * 65535) : enc(u); U[n * 2 + 1] = sheet ? Math.round(w * 65535) : enc(w); return n++;
    },
    tri(a, b, c) { if (k + 3 <= I.length) { I[k++] = a; I[k++] = b; I[k++] = c; } return S; },
    /** four corners, counterclockwise seen from the front. uv: metres [[u, v] x 4], else measured from the first corner */
    quad(a, b, c, d, col, kind = 0, uv = null, sheet = false) {
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; if (hypot(...m) < 1e-9) m = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
      const w = hypot(...e) || hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]), h = hypot(...f), q = uv || [[0, 0], [w, 0], [w, h], [0, h]], i = [a, b, c, d].map((p, j) => S.v(...p, ...m, Array.isArray(col?.[0]) ? col[j] : col, kind, ...q[j], sheet)); return S.tri(i[0], i[1], i[2]).tri(i[0], i[2], i[3]);
    },
    /** upright face that looks to +z, its lower middle at x, y, z */
    face: (x, y, z, w, h, col, kind = 0) => S.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], col, kind),
    /** box standing on y. skip: letters of the sides to leave out, of 'bfudlr' (back, front, up, down, left, right) */
    box(x, y, z, w, h, d, col, kind = 0, skip = 'd', topCol = null) {
      const a = x - w / 2, b = x + w / 2, e = y + h, f = z + d / 2, g = z - d / 2, no = s => skip.includes(s);
      if (!no('f')) S.quad([a, y, f], [b, y, f], [b, e, f], [a, e, f], col, kind); if (!no('b')) S.quad([b, y, g], [a, y, g], [a, e, g], [b, e, g], col, kind);
      if (!no('u')) S.quad([a, e, f], [b, e, f], [b, e, g], [a, e, g], topCol ?? col, kind); if (!no('d')) S.quad([a, y, g], [b, y, g], [b, y, f], [a, y, f], col, kind);
      if (!no('r')) S.quad([b, y, f], [b, y, g], [b, e, g], [b, e, f], col, kind); if (!no('l')) S.quad([a, y, g], [a, y, f], [a, e, f], [a, e, g], col, kind); return S;
    },
    /** turned on the wheel: rows of [radius, height] from below, outside. cols: one colour or one for each row */
    lathe(rows, sides, x, y, z, col, kind = 0) {
      const s0 = n, W = kind ? sides + 1 : sides; rows.forEach(([r, h], j) => { const p = rows[max(0, j - 1)], q = rows[min(rows.length - 1, j + 1)], dr = q[0] - p[0], dh = q[1] - p[1]; for (let i = 0; i < W; i++) { const t = i / sides * 2 * PI, c = cos(t), s = sin(t); S.v(x + c * r, y + h, z + s * r, c * dh, -dr, s * dh, Array.isArray(col) && col.length === rows.length ? col[j] : col, kind, i / sides * 2 * PI * max(.02, r), h); } });
      for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < sides; i++) { const a = s0 + j * W + i, b = a + W, e = i + 1 < W ? 1 : 1 - W; S.tri(a, b, b + e).tri(a, b + e, a + e); } return S;
    },
    disc(x, y, z, r, sides, col, kind = 0) { const c = S.v(x, y, z, 0, 1, 0, col, kind, 0, 0), s0 = n; for (let i = 0; i <= sides; i++) { const t = -i / sides * 2 * PI; S.v(x + cos(t) * r, y, z + sin(t) * r, 0, 1, 0, col, kind, cos(t) * r, sin(t) * r); } for (let i = 0; i < sides; i++) S.tri(c, s0 + i, s0 + i + 1); return S; },
    /** flat many-sided face: pts counterclockwise, uv in metres for each */
    fan(pts, uv, col, kind = 0) { const m = [0, 0, 0]; pts.forEach((p, j) => { const q = pts[(j + 1) % pts.length]; m[0] += (p[1] - q[1]) * (p[2] + q[2]); m[1] += (p[2] - q[2]) * (p[0] + q[0]); m[2] += (p[0] - q[0]) * (p[1] + q[1]); }); const i = pts.map((p, j) => S.v(...p, ...m, col, kind, ...uv[j])); for (let j = 1; j + 1 < i.length; j++) S.tri(i[0], i[j], i[j + 1]); return S; },
    /** egg with upper and lower colour. n rings, m sides; low: 0 a whole one, 1 only its upper half */
    egg(x, y, z, rx, ry, rz, rings, sides, col, kind = 0, under = col, half = false) {
      const s0 = n, a = rgb(col), b = rgb(under); for (let j = 0; j <= rings; j++) { const p = half ? j / rings * PI / 2 : j / rings * PI, h = cos(p), r = sin(p), t = half ? 1 - h * .35 : (1 - h) / 2, c = a.map((v, i) => v + (b[i] - v) * t); for (let i = 0; i <= sides; i++) { const q = i / sides * 2 * PI, X = cos(q) * r, Z = sin(q) * r; S.v(x + X * rx, y + h * ry, z + Z * rz, X / rx, h / ry, Z / rz, c, kind, X * rx, Z * rz); } }
      for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) { const p = s0 + j * (sides + 1) + i, q = p + sides + 1; if (j) S.tri(p, p + 1, q); if (half || j < rings - 1) S.tri(p + 1, q + 1, q); } return S;
    },
    /** pipe through points. r: one radius or one for each point */
    tube(pts, r, sides, col, kind = 0) {
      const s0 = n, W = kind ? sides + 1 : sides; let run = 0; pts.forEach((p, j) => { const a = pts[max(0, j - 1)], b = pts[min(pts.length - 1, j + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1, t = d.map(v => v / l), up = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; if (j) run += hypot(p[0] - pts[j - 1][0], p[1] - pts[j - 1][1], p[2] - pts[j - 1][2]);
        const e = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], m = hypot(...e), g = e.map(v => v / m), f = [g[1] * t[2] - g[2] * t[1], g[2] * t[0] - g[0] * t[2], g[0] * t[1] - g[1] * t[0]], R = Array.isArray(r) ? r[j] : r;
        for (let i = 0; i < W; i++) { const q = i / sides * 2 * PI, X = cos(q), Y = sin(q), m = [0, 1, 2].map(o => g[o] * X + f[o] * Y); S.v(p[0] + m[0] * R, p[1] + m[1] * R, p[2] + m[2] * R, ...m, col, kind, run, i / sides * 2 * PI * R); } });
      for (let j = 0; j + 1 < pts.length; j++) for (let i = 0; i < sides; i++) { const a = s0 + j * W + i, b = a + W, e = i + 1 < W ? 1 : 1 - W; S.tri(a, b, b + e).tri(a, b + e, a + e); } return S;
    },
    /** a card that turns to the eye: steam (w, h over y; col 0 for a small one over a bowl) or the shine round a bulb */
    card(x, y, z, w, h, kind, col = 0xffffff) { const i = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([a, b]) => S.v(x, y, z, 0, 1, 0, col, kind, a * w / 2, b * h)); return S.tri(i[0], i[1], i[2]).tri(i[0], i[2], i[3]); },
  };
  return S;
}

/** Letters. write(S, face, text, x, y, z, size, col, { lit, deep, wide }): a line looking to +z, its middle at x, y. deep: how far the letters stand off the board */
export function lettering(sheet) {
  const { w, h, cell, size, faces } = sheet, pick = (f, c) => faces[f][c] ? [f, faces[f][c]] : [Object.keys(faces).find(q => faces[q][c]), Object.values(faces).map(q => q[c]).find(Boolean)];
  const width = (f, t) => [...t].reduce((s, c) => s + (c === ' ' ? .32 : pick(f, c)[1]?.[2] ?? 0), 0);
  return { width, write(S, f, text, x, y, z, high, col, { lit = false, deep = 0, max: most = 1e9, side = 0x5a5e62 } = {}) {
    const k = min(1, most / (width(f, text) * high)), H = high * k; let X = x - width(f, text) * H / 2; const R = H * cell / size / 2;
    const layers = deep ? [[z + deep * .4, side, KIND.ink]] : []; layers.push([z + deep, col, lit ? KIND.lit : KIND.ink]);
    for (const [Z, c, kind] of layers) { let p = X; for (const g of text) { if (g === ' ') { p += .32 * H; continue; } const [, q] = pick(f, g); if (!q) continue; const m = p + q[2] * H / 2, u0 = (q[0] * cell + .5) / w, u1 = ((q[0] + 1) * cell - .5) / w, v0 = ((q[1] + 1) * cell - .5) / h, v1 = (q[1] * cell + .5) / h; S.quad([m - R, y - R, Z], [m + R, y - R, Z], [m + R, y + R, Z], [m - R, y + R, Z], c, kind, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], true); p += q[2] * H; } }
    return S;
  } };
}

const HEAD = `uniform float yT,yN,yO,yD;varying vec2 yQ;varying vec3 yW,yN3;
float yH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float yV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(yH(i),yH(i+vec2(1,0)),f.x),mix(yH(i+vec2(0,1)),yH(i+1.),f.x),f.y);}
float yF(vec2 p){return yV(p)*.6+yV(p*2.7+3.1)*.28+yV(p*7.1+9.2)*.12;}
`;
// the surfaces. in: c colour (linear), m metres on the face, k kind. out: c, yR roughness, yM metal, yE own light, yG share of the lamps at night, a alpha
const SURFACE = `
float yk=floor(vColor.a*255.+.5),k=mod(yk,64.);vec3 c=pow(vColor.rgb,vec3(2.2));if(k<8.||k>11.5)c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.82);vec2 m=yQ*64.-32.;float px=max(length(dFdx(m)),length(dFdy(m)));
float yR=.8,yM=0.,yG=.55,a=1.;vec3 yE=vec3(0.);float dirt=yF(yW.xz*.9+yW.y*.7);
if(k<.5){c*=.9+.2*dirt;}
else if(k<1.5){float b=yV(vec2(m.x*3.,m.y*120.));c*=.84+.2*dirt+.12*(b-.5)*(1.-smoothstep(.002,.012,px));yR=.36+.2*dirt;yM=.35;yG=.4;}
else if(k<2.5){float t=fract(m.x/.14),i=floor(m.x/.14);float g=smoothstep(0.,.08+px*7.,t)*smoothstep(1.,.92-px*7.,t);c*=(.78+.35*yH(vec2(i,3.))+.2*(yV(vec2(m.x*60.,m.y*2.+i))-.5))*mix(.62,1.,mix(g,.85,smoothstep(.02,.1,px)));yR=.6;yG=1.1;}
else if(k<3.5){float s=yV(yW.xz*240.+yW.y*170.);c*=.9+.14*s*(1.-smoothstep(.002,.008,px))+.05*dirt;yR=.7;yG=.75;}
else if(k<4.5){float f=yF(m*vec2(9.,3.)+c.r*40.);c*=.72+.5*f;yR=.95;yG=.6;}
else if(k<5.5){vec3 N=normalize(yN3),T=normalize(vec3(N.z,0.,-N.x)),V=normalize(yW-cameraPosition);if(dot(V,N)>0.){N=-N;}float vz=max(.05,-dot(V,N)),vx=dot(V,T)/vz,vy=V.y/vz,D=2.6;vec2 b=m+vec2(vx,vy)*D;float t=1.;vec3 r;
float up=vy>0.?(2.62-m.y)/vy:vy<0.?-m.y/vy:9.;if(up<D){vec2 f=vec2(m.x+vx*up,up);if(vy>0.){float l=smoothstep(.12,.05,abs(fract(f.x/1.7)-.5)*1.7)*smoothstep(.75,.65,abs(f.y-1.4));r=vec3(.42,.38,.3)*.6+vec3(1.5,1.35,1.05)*l*yO;}else{vec2 g=abs(fract(f/.4)-.5);r=vec3(.40,.36,.30)*(1.-.35*step(.47,max(g.x,g.y)));}}
else{r=mix(vec3(.60,.53,.40),vec3(.34,.20,.10),step(b.y,1.));vec2 q=vec2(b.x/1.25,(b.y-1.35)/.75),i=floor(q),f=fract(q);if(i.y==0.&&f.x>.12&&f.x<.88&&f.y>.1&&f.y<.9){r=mix(vec3(.74,.70,.6),vec3(.42,.14,.10),step(.72,yH(i+2.)));float ln=step(.3,fract(f.y*5.))*step(.2,f.x)*step(f.x,.3+.5*yH(vec2(floor(f.y*5.),i.x)));r=mix(r,r.g>.4?vec3(.3,.22,.2):vec3(.8,.66,.45),ln*.5);}}
float z1=1.25;vec2 h=m+vec2(vx,vy)*z1;float tb=step(h.y,.76)*step(.70,h.y)*step(.14,fract(h.x/1.5))+step(h.y,.72)*step(abs(fract(h.x/1.5)-.57),.03);float ps=length((vec2(fract(h.x/1.5)*1.5-.55,h.y-.98))*vec2(1.,.55));if(tb>.5)r=vec3(.45,.27,.13);else if(h.y<1.16&&h.y>.45&&abs(fract(h.x/3.)*3.-.55)<.2-.1*step(.98,h.y)&&yH(vec2(floor(h.x/3.),5.))>.35)r=h.y>.98?vec3(.32,.2,.14):vec3(.13,.15,.22);
r*=mix(.10,1.,yO);float fog=.10*yF(yW.xz*.6+yW.y);c=mix(r*.16,vec3(.5),fog);yR=.1;yM=.0;yE=r*(.34+.3*yN);yG=0.;}
else if(k<6.5){float t=fract(m.y/.115),sl=mix(.5,1.12,smoothstep(0.,.9,t))*mix(.45,1.,smoothstep(.0,.13,t)),fr=abs(fract(m.x/1.15+.5)-.5)*1.15;c*=mix(sl,.86,smoothstep(.03,.09,px));c=mix(vec3(.62,.64,.64),c,smoothstep(.028,.034+px,fr));c*=.88+.2*dirt;yR=.55;yG=.3;}
else if(k<7.5){float se=abs(fract(m.y/1.25)-.5)*1.25;c*=.94+.06*smoothstep(.0,.02+px,se);c*=.92+.12*yF(m*vec2(.35,1.2));yR=.9;yE=c*yD*(gl_FrontFacing?.10:.46);yG=.2;}
else if(k<8.5){yE=c*mix(1.6,5.,yN)*yO;c*=.5;}
else if(k<9.5){vec2 b=smoothstep(vec2(.0),vec2(.05),vec2(m.x,m.y));yE=c*mix(.62,1.25,yN)*max(yO,.0);c*=mix(.55,.6,yO);yR=.3;}
else if(k<11.5){float d=texture2D(yL,yQ).r,w=max(fwidth(d)*.75,.012);a=smoothstep(.5-w,.5+w,d);if(a<.02)discard;float e=smoothstep(.5,.72,d);c*=.86+.14*e;yR=.4;if(k>10.5)yE=c*mix(.42,1.5,yN)*max(yO,.12);}
else if(k<12.5){c*=.93+.1*dirt;yR=.28;yG=.6;}
else if(k<13.5){float s=yV(m*90.),t=yV(m*24.);c*=.78+.28*t+.18*s*(1.-smoothstep(.003,.012,px));yR=.2;yG=.95;}
else if(k<14.5){vec2 g=vec2(m.x/.34,m.y/.26);g.x+=.5*mod(floor(g.y),2.);vec2 i=floor(g),f=fract(g);float e=min(min(f.x,1.-f.x)*.34,min(f.y,1.-f.y)*.26+.02*abs(f.x-.5));c*=.74+.42*yH(i)*yH(i.yx+4.);c*=mix(.6,1.,smoothstep(.004,.016+px,e));yR=.7;yG=.3;}
else if(k<15.5){vec2 e=m*(c.b<.5?2.5:1.);vec2 q=vec2(e.x*1.6,e.y);float s=yF(vec2(q.x*3.+yW.x,q.y*2.6-yT*.55))*yF(vec2(q.x*5.-yW.z,q.y*4.-yT*.9));float r=1.-smoothstep(.0,1.,abs(e.x)/(.12+.3*q.y));a=clamp(s*2.6*r,0.,1.)*smoothstep(0.,.12,q.y)*(1.-smoothstep(.35,1.05,q.y))*.5*yO;if(a<.01)discard;c=vec3(.86);yE=vec3(.22)*yD+vec3(.5,.4,.28)*yN;}
else if(k<16.5){float d=length(m)*2./.7;a=pow(max(0.,1.-d),2.4)*(.10+.55*yN)*yO;if(a<.006)discard;c=vec3(0.);yE=vec3(1.,.72,.38)*1.7;}
else if(k<17.5){float t=fract(m.y/.09);c*=mix(.68,1.06,smoothstep(0.,.5,t)*smoothstep(1.,.7,t));c*=.8+.3*dirt;yR=.5;yM=.2;yG=.12;}
else if(k<18.5){float g=yV(yW.xz*70.),b=yF(yW.xz*.55),w=smoothstep(.62,.74,yF(yW.xz*.38+7.))*.7,cr=smoothstep(.006,.0,abs(yF(yW.xz*.8+20.)-.5))*.5;c*=.72+.5*b+.22*(g-.5)*(1.-smoothstep(.004,.02,px));c*=1.-.45*w;
vec2 r2=mat2(.97,-.24,.24,.97)*yW.xz,ci=floor(r2/vec2(5.2,3.7)),cf=(fract(r2/vec2(5.2,3.7))-.5)*vec2(5.2,3.7);float h1=yH(ci+5.),h2=yH(ci+31.);if(h1<.42){vec2 q=abs(cf-vec2(h2-.5,h1-.2))-vec2(.6+h2*1.1,.35+h1*1.6);float e=max(q.x,q.y)+.03*yV(yW.xz*6.);c*=mix(1.,h2<.6?.72:1.22,smoothstep(.01+px,-.01-px,e));c*=1.-.55*smoothstep(.035+px,.01,abs(e));}
vec2 mi=floor(r2/9.),mf=(fract(r2/9.)-.5)*9.-vec2(yH(mi+3.)-.5,yH(mi+8.)-.5)*5.;float md=length(mf);if(md<.42&&yH(mi+1.)<.6){float gr=step(.5,fract(mf.x*9.))*step(.5,fract(mf.y*9.));c=md>.36?vec3(.23,.22,.2):mix(vec3(.10,.095,.09),vec3(.17,.16,.15),gr)*smoothstep(.36,.34,md);}
float sp=smoothstep(.62,.95,yF(yW.xz*2.3))*smoothstep(.45,.7,yV(yW.xz*.4+3.));c*=1.-.45*sp;float gum=step(.93,yH(floor(yW.xz*2.2)))*smoothstep(.035+px,.025,length(fract(yW.xz*2.2)-.5)/2.2);c*=1.-.4*gum*step(px,.03);
float yl=smoothstep(.055+px,.045,abs(abs(m.y)-2.35))*smoothstep(.42,.6,yF(yW.xz*1.6+4.));c=mix(c,vec3(.42,.33,.12),yl*.42*step(abs(m.x),40.));yR=mix(.92,.22,w);yG=.5;}
else if(k<19.5){vec2 g=vec2(m.x/.21,m.y/.105);g.x+=.5*mod(floor(g.y),2.);vec2 i=floor(g),f=fract(g);float e=min(min(f.x,1.-f.x)*.21,min(f.y,1.-f.y)*.105);c*=mix(.72+.4*yH(i),.93+.08*yH(i),smoothstep(.35,.55,c.g))*mix(mix(.55,.8,smoothstep(.35,.55,c.g)),1.,mix(smoothstep(.002,.008+px,e),.85,smoothstep(.02,.06,px)));c*=.8+.35*yF(yW.xz*.6);yR=.88;}
else if(k<20.5){float kd=vColor.g;vec3 t;float sh=1.;if(kd>.7){vec2 g=vec2(m.x/.085,(m.y-.1)/1.12);float row=floor(g.y);g.x+=yH(vec2(row,2.))*3.;float i=floor(g.x),fx=fract(g.x),f=fract(g.y),q=yH(vec2(i,row)),w=.5+.5*smoothstep(0.,.25,.95-f);t=q<.3?vec3(.03,.04,.08):q<.5?vec3(.10,.11,.12):q<.62?vec3(.22,.05,.05):q<.74?vec3(.05,.10,.09):q<.86?vec3(.25,.22,.17):vec3(.10,.14,.26);float fold=yV(vec2(m.x*46.,m.y*2.5+i));t*=.55+.9*fold;float on=step(f,.9)*step(.08+.2*yH(vec2(i,row+3.)),f)*step(abs(fx-.5),.5*w);t=mix(vec3(.02),t,on);if(abs(f-.95)<.012)t=vec3(.4);}
else if(kd<.2){vec2 g=vec2(m.x/.34,m.y/.3);float row=floor(g.y);g.x+=yH(vec2(row,c.r*7.))*2.;vec2 i=vec2(floor(g.x),row),f=fract(g)-.5;float q=yH(i+c.r*3.),r=.3+.18*yH(i+4.),d=length(f*vec2(.34,.3)/.3+vec2(0.,.5-r-.04)*vec2(0.,1.))/r;t=vec3(.035,.037,.04);vec3 s=q<.62?vec3(.40,.42,.43):q<.74?vec3(.36,.05,.05):q<.86?vec3(.05,.16,.36):vec3(.40,.38,.33);if(d<1.){float a=atan(f.y,f.x);t=s*(.45+.35*smoothstep(1.,.86,d)-.25*smoothstep(.84,.8,d)+.5*pow(abs(cos(a*2.+q*6.)),6.)*step(d,.8));}if(fract(g.y)<.05)t=vec3(.22,.22,.21);}
else{float row=floor(m.y/.44),f=fract(m.y/.44),wd=.24+.22*yH(vec2(row,c.r*9.));float x=m.x/wd+yH(vec2(row,2.))*3.,i=floor(x),fx=fract(x),q=yH(vec2(i*.31,row+c.r*9.)),h=.42+.45*yH(vec2(i,row+5.)),h2=h-.05*yV(vec2(m.x*22.,i));t=vec3(.03,.027,.024);
if(q<.5){if(f<h){t=mix(vec3(.30,.19,.10),vec3(.40,.29,.17),yH(vec2(i,row+8.)))*(.72+.3*f/h);t=mix(t,vec3(.42,.36,.26),step(abs(fx-.5),.07)*.6);t*=mix(1.,.35,step(.96,fx)+step(fx,.03));if(q<.22&&abs(f/h-.45)<.17&&abs(fx-.5)<.33)t=mix(vec3(.12,.2,.12),vec3(.34,.08,.05),step(.11,q));}}
else if(q<.88){float e=abs(fx-.5)*2.;float hb=h2*sqrt(max(0.,1.-.55*e*e));if(f<hb&&e<.94){vec3 b=q<.6?vec3(.36,.30,.2):q<.7?vec3(.33,.13,.07):q<.79?vec3(.20,.24,.13):vec3(.42,.40,.34);t=b*(.5+.6*yV(m*70.)+.25*yV(m*17.))*(1.1-.5*e*e);t+=.14*smoothstep(.62,.8,yV(vec2(m.x*31.+i,m.y*13.)));}}
else if(f<.5){t=vec3(.34,.36,.35)*(.75+.25*f*2.);t*=mix(1.,.4,step(.95,fx)+step(fx,.04));}
if(f>.955)t=vec3(.17,.145,.12);t*=.75+.25*f;}
sh=.35+.65*smoothstep(3.,.9,m.y);c=t*sh;yR=.8;yE=c*vec3(1.,.86,.62)*(.16+.75*yN)*yO;yG=.2;}
else if(k<21.5){float s=yV(m*70.+c.g*30.),t=yV(m*170.);c*=.55+.6*s+.3*t*(1.-smoothstep(.002,.008,px));yR=.75;yG=1.;}
else if(k<22.5){float s=.46,x=abs(fract(m.x/s)-.5)*s,e=min(m.y,abs(1.1-m.y));float bar=min(min(e,x),abs(fract(m.x/s+m.y/1.1)-.5)*s*.8);a=1.-smoothstep(.026,.034+px*.7,bar);if(px>.12)a=.45;if(a<.05)discard;yR=.5;yG=.3;}
else{vec2 w=mat2(.8,.6,-.6,.8)*m;float b=yV(vec2(m.x*90.,m.y*4.)),sw=abs(sin(w.x*38.+2.*yV(w*3.)));c*=.66+.22*b+.22*dirt+.16*smoothstep(.75,1.,sw)*(1.-smoothstep(.004,.02,px));yR=.34;yM=.5;yG=.9;}
diffuseColor=vec4(c,a);`;
const HIDE = `float yk0=floor(color.a*255.+.5);bool yOff=(yk0>127.5&&yO>.5)||(yk0>63.5&&yk0<127.5&&yO<.5);`;
const GRID = '#include <begin_vertex>\ntransformed=aN.w>.5?yA+position*32.:position*128.;';
export const uniforms = () => ({ yA: { value: [0, 0, 0] }, yT: { value: 0 }, yN: { value: 0 }, yO: { value: 1 }, yD: { value: 1 }, yL: { value: null } });
export function paint(THREE, U) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, envMapIntensity: .7, side: THREE.DoubleSide, transparent: true, forceSinglePass: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform float yO;uniform vec3 yA;attribute vec4 aN;attribute vec2 aQ;varying vec2 yQ;varying vec3 yW,yN3;\n' + s.vertexShader.replace('#include <begin_vertex>', GRID).replace('#include <project_vertex>', `#include <project_vertex>
      yQ=aQ;yW=(modelMatrix*vec4(transformed,1.)).xyz;yN3=mat3(modelMatrix)*normal;${HIDE}float ykk=mod(yk0,64.);
      if(ykk>14.5&&ykk<16.5){vec2 q=aQ*64.-32.;if(ykk<15.5){vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;mvPosition.xyz+=up*q.y+vec3(q.x*(.6+.5*q.y),0.,.02);}else mvPosition.xyz+=vec3(q.x,q.y-.35,.05);gl_Position=projectionMatrix*mvPosition;if(ykk>15.5)yQ=vec2(q.x,q.y-.35)/64.+.5;}
      if(ykk>17.5&&ykk<19.5&&normal.y>.7){vec4 q=projectionMatrix*vec4(mvPosition.xyz*.975,1.);gl_Position.z=q.z/q.w*gl_Position.w;}
      if(yOff)gl_Position=vec4(2.,2.,2.,1.);`);
    s.fragmentShader = HEAD + 'uniform sampler2D yL;\n' + s.fragmentShader.replace('#include <color_fragment>', SURFACE)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=yR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=yM;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=yE+diffuseColor.rgb*(vec3(1.,.8,.54)*yN*yO*yG*1.25+vec3(.92,.97,1.)*yD*.40);');
  };
  m.customProgramCacheKey = () => 'yeongdeungpo-5';
  // the shadow: the same corners are left out, and steam and shine throw none
  const d = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  d.onBeforeCompile = s => { s.uniforms.yO = U.yO; s.uniforms.yA = U.yA; s.vertexShader = 'uniform float yO;uniform vec3 yA;attribute vec4 color,aN;\n' + s.vertexShader.replace('#include <begin_vertex>', GRID).replace('#include <project_vertex>', `#include <project_vertex>\n${HIDE}float q=mod(yk0,64.);if(yOff||(q>7.5&&q<11.5)||(q>14.5&&q<16.5)||(q>21.5&&q<22.5))gl_Position=vec4(2.,2.,2.,1.);`); };
  d.customProgramCacheKey = () => 'yeongdeungpo-depth-2';
  return { material: m, depth: d };
}
export function geometry(THREE, S) {
  const g = new THREE.BufferGeometry(); for (const [k, a, n, norm] of [['position', S.P, 4, true], ['normal', S.N, 4, true], ['color', S.C, 4, true], ['aQ', S.U, 2, true]]) g.setAttribute(k, new THREE.BufferAttribute(a, n, !!norm)); g.setAttribute('aN', g.attributes.normal); g.setIndex(new THREE.BufferAttribute(S.I, 1)); return g;
}
