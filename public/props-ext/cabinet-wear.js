// Street wear for the pad-mounted power cabinets (ground-boxes.js, 지상기기). A new cabinet is plain painted steel, but the ones on
//   Gangnam-daero and most Seoul pavements carry a yellow high-voltage sticker, a stencilled type label, a red "no bills" stencil
//   (광고물 부착금지) and, despite it, flyers, scraped-off sticker residue, shop stickers and marker scribbles; rain leaves streaks under
//   the roof lip, the pavement splashes dirt up the lower 30 cm and shoes and bags scuff the doors.
//   How: one canvas atlas (ATLAS_W x ATLAS_H, ATLAS_C x ATLAS_R cells, each cell one door face 1.7 x 1.13 m) holds the decals with
//   alpha, drawn once at load; the material shader picks a cell per face from a hash of the instance position, so the two faces of one
//   cabinet differ and neighbours differ. Dirt, streaks, mottling and scuffs are procedural in the same shader (no extra texture).
//   No draw calls added (same instanced mesh), one 1024 x 512 texture (about 2.7 MB with mipmaps).
//   All text is made up and generic: no operator logo, no real asset number, no phone number or business name. The mix and density of
//   flyers and stickers is an estimate from looking at Seoul streets, not survey data.
import { streetLit } from '../app-ext/prop-wear.js';
export const ATLAS_W = 1024, ATLAS_H = 512, ATLAS_C = 2, ATLAS_R = 2, FACE_L = 1.7, FACE_Y0 = .12, FACE_H = 1.13;
export const CELLS = ATLAS_C * ATLAS_R;

// small seeded generator so the atlas is the same on every load (and in node tests)
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// the decal plan of one cell, in metres on the door face (x 0..FACE_L from the viewer's left, y 0..FACE_H up from the plinth top).
//   Kept separate from drawing so a test can check it without a canvas.
export function cellPlan(k) {
  const r = rng(9173 + k * 7919), out = [];
  // the high-voltage warning sticker sits on the left door at chest height on every cabinet
  out.push({ t: 'warn', x: .18 + r() * .12, y: .62 + r() * .1, w: .22, h: .17 });
  // stencilled type label high on the right door
  out.push({ t: 'label', x: 1.02 + r() * .2, y: .8, w: .42, h: .09, no: 100 + Math.floor(r() * 900) });
  // "no bills" stencil on half of the faces (the other half had it painted over or never had it)
  if (k % 2 === 0) out.push({ t: 'nobill', x: .85 + r() * .15, y: .44 + r() * .08, w: .62, h: .09 });
  // flyers: one to four, some torn, some layered
  const nf = 1 + Math.floor(r() * (k === 3 ? 2 : 4));
  for (let i = 0; i < nf; i++) out.push({ t: 'flyer', x: .1 + r() * 1.35, y: .3 + r() * .6, w: .15 + r() * .1, h: .21 + r() * .1, a: (r() - .5) * .25, c: Math.floor(r() * 4), torn: r() < .45, fade: .75 + r() * .25 });
  // scraped residue where earlier flyers were removed
  const nr = 2 + Math.floor(r() * 3);
  for (let i = 0; i < nr; i++) out.push({ t: 'residue', x: .08 + r() * 1.5, y: .25 + r() * .75, w: .06 + r() * .12, h: .04 + r() * .1 });
  // round and square shop stickers
  const ns = 1 + Math.floor(r() * 3);
  for (let i = 0; i < ns; i++) out.push({ t: 'sticker', x: .1 + r() * 1.5, y: .35 + r() * .7, w: .05 + r() * .04, c: Math.floor(r() * 5), sq: r() < .4 });
  // marker scribbles on one cell
  if (k === 1) out.push({ t: 'scribble', x: .55 + r() * .3, y: .5 + r() * .2, w: .3, h: .12 });
  return out;
}

const FLY = ['#f2eee2', '#f3d64e', '#ee8fa6', '#7fb4e0'], STK = ['#e5392f', '#1d6fd1', '#f2b705', '#2a9d5c', '#ffffff'];
const FLY_WORDS = ['원룸 전세', '급매', '전단 모집', '이사 짐센터', '개업 기념', '수강생 모집'];

function torn(g, w, h, r) {
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * (.5 + r() * .3));
  for (let x = w; x > 0; x -= w / 8) g.lineTo(x, h * (.35 + r() * .55));
  g.lineTo(0, h * (.4 + r() * .4)); g.closePath();
}

// draws the atlas into a canvas (2d context); returns false without one
export function drawCabinetAtlas(cv) {
  cv.width = ATLAS_W; cv.height = ATLAS_H; const g = cv.getContext('2d'); if (!g) return false;
  g.clearRect(0, 0, ATLAS_W, ATLAS_H);
  const cw = ATLAS_W / ATLAS_C, ch = ATLAS_H / ATLAS_R;
  for (let k = 0; k < CELLS; k++) {
    const r = rng(511 + k * 131);
    g.save();
    // cell k: column k % C, row from the top floor(k / C); metres to pixels with y up
    g.translate((k % ATLAS_C) * cw, Math.floor(k / ATLAS_C) * ch + ch); g.scale(cw / FACE_L, -ch / FACE_H);
    for (const d of cellPlan(k)) {
      g.save(); g.translate(d.x, d.y);
      // text in metres: font size m metres, drawn at pixel scale (tiny fractional px fonts are unreliable) and flipped upright
      const text = (s, m, wt, col, x, y, w) => { const k = ch / FACE_H; g.save(); g.translate(x, y); g.scale(1 / k, -1 / k); g.fillStyle = col; g.font = wt + ' ' + Math.round(m * k) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0, w * k); g.restore(); };
      if (d.t === 'warn') {
        g.fillStyle = '#1a1a14'; g.fillRect(0, 0, d.w, d.h);
        g.fillStyle = '#f5c800'; g.fillRect(.008, .008, d.w - .016, d.h - .016);
        // black triangle with a lightning bolt on the left third
        g.fillStyle = '#16140f'; g.beginPath(); g.moveTo(.02, .03); g.lineTo(.1, .03); g.lineTo(.06, .13); g.closePath(); g.fill();
        g.fillStyle = '#f5c800'; g.beginPath(); g.moveTo(.064, .118); g.lineTo(.05, .078); g.lineTo(.063, .078); g.lineTo(.056, .045); g.lineTo(.072, .088); g.lineTo(.059, .088); g.closePath(); g.fill();
        text('위험', .055, '900', '#16140f', .16, .12, .1);
        text('고압전기', .032, '800', '#16140f', .16, .068, .11);
        text('DANGER', .02, '700', '#16140f', .16, .032, .1);
        // sun-faded corner
        g.globalAlpha = .25; g.fillStyle = '#ffffff'; g.fillRect(d.w * .55, 0, d.w * .45, d.h * .35);
      } else if (d.t === 'label') {
        text('지상변압기 ' + d.no, .06, '700', 'rgba(20,24,22,.82)', d.w / 2, d.h / 2, d.w);
      } else if (d.t === 'nobill') {
        text('광고물 부착금지', .075, '900', 'rgba(196,30,26,.78)', d.w / 2, d.h / 2, d.w);
      } else if (d.t === 'flyer') {
        g.rotate(d.a); g.globalAlpha = d.fade;
        g.fillStyle = FLY[d.c];
        if (d.torn) { torn(g, d.w, d.h, r); g.fill(); } else g.fillRect(0, 0, d.w, d.h);
        g.save(); if (d.torn) { torn(g, d.w, d.h, rng(7)); g.clip(); }
        g.fillStyle = ['#c0392b', '#1f4e9c', '#222222', '#c46b00'][d.c]; g.fillRect(.012, d.h - .05, d.w - .024, .036);
        text(FLY_WORDS[(d.c * 3 + Math.floor(d.x * 10)) % FLY_WORDS.length], .03, '800', '#ffffff', d.w / 2, d.h - .032, d.w - .03);
        g.fillStyle = 'rgba(40,40,40,.55)';
        for (let y = d.h - .075; y > .02; y -= .022) g.fillRect(.015, y, (d.w - .03) * (.45 + r() * .55), .008);
        g.restore();
        // tape corners
        g.fillStyle = 'rgba(235,232,215,.7)'; g.fillRect(-.01, d.h - .012, .035, .02); g.fillRect(d.w - .025, d.h - .012, .035, .02);
      } else if (d.t === 'residue') {
        g.globalAlpha = .55; g.fillStyle = '#e9e4d6';
        g.beginPath(); g.moveTo(0, 0);
        for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI * 2; g.lineTo(d.w / 2 + Math.cos(a) * d.w / 2 * (.6 + r() * .4), d.h / 2 + Math.sin(a) * d.h / 2 * (.6 + r() * .4)); }
        g.closePath(); g.fill();
        g.globalAlpha = .35; g.fillStyle = '#8b8470'; g.fillRect(d.w * .2, d.h * .3, d.w * .5, d.h * .25);
      } else if (d.t === 'sticker') {
        g.fillStyle = STK[d.c];
        if (d.sq) g.fillRect(0, 0, d.w, d.w * .7); else { g.beginPath(); g.arc(d.w / 2, d.w / 2, d.w / 2, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = d.c === 4 ? '#333333' : '#ffffff'; g.fillRect(d.w * .2, d.w * .3, d.w * .6, d.w * .1);
      } else if (d.t === 'scribble') {
        g.strokeStyle = 'rgba(25,25,35,.75)'; g.lineWidth = .008; g.beginPath(); g.moveTo(0, d.h / 2);
        for (let x = 0; x <= d.w; x += .02) g.lineTo(x, d.h / 2 + Math.sin(x * 60 + r()) * d.h * .35 * r());
        g.stroke();
      }
      g.restore();
    }
    g.restore();
  }
  return true;
}

// shader patch for the cabinet material. Needs the geometry's vertex colour (body parts are pure white, plinth .72 grey) and local
//   coordinates (x along, z across, y up). l, d: cabinet length and depth.
export function patchCabinet(mat, tex, l, d) {
  mat.onBeforeCompile = s => {
    s.uniforms.uWear = { value: tex };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCwP,vCwN,vCwC;varying float vCwS;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCwP=position;vCwN=normal;vCwC=color;\n#ifdef USE_INSTANCING\nvCwS=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);\n#elif defined(USE_BATCHING)\nvCwS=fract(sin(dot(batchingMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);\n#else\nvCwS=.5;\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uWear;varying vec3 vCwP,vCwN,vCwC;varying float vCwS;
float cwH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float cwN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cwH(i),cwH(i+vec2(1.,0.)),f.x),mix(cwH(i+vec2(0.,1.)),cwH(i+1.),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec3 n=vCwN;float y=vCwP.y;bool sd=abs(n.z)>.5,en=abs(n.x)>.5;
vec2 fc=sd?vec2(vCwP.x*sign(n.z),y):en?vec2(-vCwP.z*sign(n.x),y):vCwP.xz;
float body=step(.97,vCwC.r*vCwC.g*vCwC.b),plinth=step(.6,vCwC.r)*(1.-step(.8,vCwC.r));
vec2 q=fc+vCwS*31.;
float m=.86+.16*cwN(q*7.)+.06*cwN(q*31.);
if(body>.5){
 if(sd&&abs(abs(vCwP.z)-${(d / 2).toFixed(3)})<.003){
  float cell=mod(floor(vCwS*${CELLS}.)+(n.z<0.?1.:0.),${CELLS}.);
  vec2 uv=clamp(vec2((fc.x+${(l / 2).toFixed(3)})/${FACE_L.toFixed(3)},(y-${FACE_Y0.toFixed(3)})/${FACE_H.toFixed(3)}),.002,.998);
  vec4 dc=texture2D(uWear,(vec2(mod(cell,${ATLAS_C}.),${ATLAS_R - 1}.-floor(cell/${ATLAS_C}.))+uv)/vec2(${ATLAS_C}.,${ATLAS_R}.));
  diffuseColor.rgb=mix(diffuseColor.rgb,dc.rgb,dc.a);
 }
 if(n.y<.5){
  float st=smoothstep(.55,.9,cwN(vec2(fc.x*26.+vCwS*50.,y*1.5)))*smoothstep(.15,1.2,y)*.45;
  float sc=step(.86,cwN(fc*vec2(38.,24.)+7.))*(1.-smoothstep(.2,.9,y))*.16;
  float dirt=1.-smoothstep(.1,.3+.22*cwN(vec2(fc.x*5.,3.)),y);
  diffuseColor.rgb*=m*(1.-st);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.065,.055),dirt*.8);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.78,.74),sc);
 } else diffuseColor.rgb*=m*.8;
} else if(plinth>.5) diffuseColor.rgb*=(.55+.3*cwN(q*12.))*(n.y>.5?.7:1.)*(.6+.4*smoothstep(0.,.12,y));
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.18*cwN(vCwP.xy*9.+vCwS*13.),0.,1.);');
  };
  mat.customProgramCacheKey = () => 'cabinet-wear-v2';
  return streetLit(mat);
}
