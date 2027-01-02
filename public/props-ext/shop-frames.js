// Real parts on the shop fronts near the camera.
//   Windows: transom, middle post, side frames, base rails and lip.
//   Above them: the empty sign board as a box off the wall with a metal cap and a drip edge, lamps over some boards,
//   a small canopy over the door of a lobby. Below: a stone step at the door. A board with a real sign gets only cap and drip edge.
//   The face of an empty board is drawn in the box material (boardFace): folded metal sheets with open seams, ribbed sheet, upright
//   slats or a light box, with rain marks and dust. After dark the lamps light it, letters glow on it and a pale light box shines.
//   A board on which floor-signs.js writes no trade word shows the darker outline, bolt holes and rust marks of a sign that was taken off.
//   Finish, wear, light and the outline are estimates and never show letters.
//   Fronts differ: about three wide windows in ten are folding glass (paired leaf posts with a dark joint, a kick panel
//   under each leaf). The others stand on a stone, tile, metal or wood plinth that comes 8 cm off the wall.
//   Which shop has what, the plinth colours and the leaf widths are estimates, not a survey.
//   The doors have their own frames and handles (public/props/shop-fronts.js), so the bars leave the door itself out.
//   The shop shader paints these parts flat on one quad per wall. This module reads the same quads (bay count, building seed)
//   and puts a thin box over each painted bar, so the front has edges that catch the light and move against the room behind.
//   Stair bays (stairOf): the way up to the other floors beside the shops. The shader paints the clad wall, the doorway, the stairs inside and
//   the floor board. Here come the steel frame, the board's edge and mailboxes. Which bay is one, its sizes and mailboxes are estimates.
//   The painted bars stay underneath. Beyond RANGE only they remain. Shuttered bays get no bars.
//   Estimates: bar depths are common aluminium shop front sizes, board depths and which boards carry lamps are guesses,
//   not a survey of each shop. The shutter boxes are drawn by public/props/shop-fronts.js.
//   Converted brick houses (cafe-fronts.js) have no board: a small plate on an arm, a dark or wooden window frame.
//   Car repair shops (garages.js) have an open bay: only the cap and the drip edge of their sign stay here.
//   Drawing: one instanced box mesh, one draw call. The layout numbers match the 'shop' section of data/streamer-shaders.json.
import { sample } from './facade-relief.js';
import { bayKey, PLATE } from './cafe-fronts.js';
import { boxList, createBoxSet, partsOff } from './box-set.js';
import { shopEntry } from '../lib/shop-entries.js';
import { doorSteps } from './shop-steps.js';
import { createShopClock } from './shop-clock.js';
import { gwanakEntrance, gwanakWall } from './gwanak-steps.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

export const RANGE = 46, HEIGHT = 4.2, MAX = 9000;
const STEP = 6, SHUT_DAY = .05, CLOSE = 26, LOBBY = .72;
// The painted board: height of its lower and upper edge, and the shader's side margin.
export const BOARD = [3.22, 4.06], margin = width => Math.max(.12, width * .026);
const smooth = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);

// 5% of shops early in the evening, 22% from about 23:00 (estimate). The same curve as in the shader and src/shop-spill.js.
export const shutShare = rate => .22 - .17 * smooth((rate - .8) / .12);

// The same rule as shOcc and closed in the shader. rate = share of shops that are lit late.
export function shuttered(seed, bay, row, night, rate, open = false) {
  if (open) return false; // a convenience store
  const h = sample(seed, bay, 29);
  if (!(night > .85)) return h <= SHUT_DAY && h >= 0;
  const dusk = smooth((night - .2) / .72);
  return h <= shutShare(rate) || sample(seed, bay, row) > rate * (.26 + .74 * dusk * dusk);
}

// Use the same clock and orientation for dressed windows, plain frames and exit points.
// The convenience store set is indexed in mesh order, before turning the wall towards the street.
export const shutterKey = (dark, rate) => dark > .85 ? rate.toFixed(2) + dark.toFixed(1) : 0;
// putRoom in src/signs.js packs ten trades per quad. A longer wall must
// never read the first shop of the next quad (four vertices, stride 16).
export const roomSlot = (vertex, bay) => bay >= 0 && bay < 10 ? vertex * 4 + bay : -1;
export function shopShut(f, i, dark, rate, open, hours, fallback) {
  const [, , , , , , , , , first, dir, count, seed, row, quad] = f;
  const slot = roomSlot(quad, dir > 0 ? i : count - 1 - i);
  const trading = hours?.get(slot) ?? fallback;
  if (trading !== undefined) return !trading;
  const always = open?.has(slot);
  return shuttered(seed, first + i * dir, row, dark, rate, always);
}

// Shop quads of one chunk: [x, z, rx, rz, nx, nz, y0, height, bay width, first bay, bay step, bays, seed, row, place of the quad in the geometry, bay where the rooms of real shops start]
//   r points to the right as seen from the street. Four vertices per quad: two at the bottom, two at the top.
export function shopFronts(position, normal, uv, px, pz, range = RANGE) {
  const out = [];
  for (let i = 0, j = 0; i + 11 < position.length; i += 12, j += 8) {
    const ax = position[i], az = position[i + 2], bx = position[i + 3], bz = position[i + 5];
    if (Math.min(ax, bx) > px + range || Math.max(ax, bx) < px - range || Math.min(az, bz) > pz + range || Math.max(az, bz) < pz - range) continue;
    const n = Math.round(Math.abs(uv[j + 2] - uv[j])), len = Math.hypot(bx - ax, bz - az), k = Math.hypot(normal[i], normal[i + 2]);
    const block = Math.floor(uv[j + 1] / 512), height = position[i + 10] - position[i + 1];
    if (n < 1 || (len < 2.6 && !shopEntry(len, ax, az, bx, bz)) || block < 1 || height < 1.8 || !(k > 0)) continue;
    const nx = normal[i] / k, nz = normal[i + 2] / k, rx = nz, rz = -nx;
    const forward = (bx - ax) * rx + (bz - az) * rz > 0, u = Math.round(uv[j]), v = Math.round(uv[j + 2]);
    // The last number is the bay where src/signs.js starts to count the rooms of real shops (putRoom).
    out.push([forward ? ax : bx, forward ? az : bz, rx, rz, nx, nz, position[i + 1], height, len / n,
      forward ? Math.min(u, v) === u ? u : u - 1 : Math.min(u, v) === v ? v : v - 1, (forward ? v > u : u > v) ? 1 : -1, n, (block - 1) >> 1, 0, i / 3, v > u ? u : Infinity]);
  }
  return out;
}

// Boxes of one bay: [from, to, bottom, top, depth, tone] in metres. Tone 0 = frame colour, 1 = bright metal.
export function bayBars(width, odd) {
  const door = odd ? .325 : width - 1.275, end = door + .95, a = .205, b = width - .205, out = [];
  const bar = (x0, x1, y0, y1, d, tone = 0) => { if (x1 - x0 > .01) out.push([x0, x1, y0, y1, d, tone]); };
  // Everything beside the door, then the two posts above it.
  for (const [x0, x1] of [[a, door - .02], [end + .02, b]]) {
    if (x1 - x0 < .3) continue;
    bar(x0, x1, .295, .345, .06, .35);
    bar(x0 === a ? a : b - .045, x0 === a ? a + .045 : b, .345, 2.93, .045);
  }
  if (width >= 3.65) { const m = (width - 1.05) / 2 + (odd ? 1.05 : 0); bar(m - .025, m + .025, .345, 2.93, .045); }
  bar(door - .02, door + .02, 2.12, 2.93, .05); bar(end - .02, end + .02, 2.12, 2.93, .05);
  bar(a, b, 2.325, 2.385, .055, .35);
  bar(a, b, 2.93, 2.99, .07);
  return out;
}

// Share of folding fronts among bays wide enough for them (estimate).
export const FOLD = .3;
export const folds = (width, seed, bay) => width >= 3.65 && sample(seed, bay, 83) < FOLD;
const PLINTH = [[.24, .20, .195, .185], [.44, .085, .088, .092], [.58, .30, .285, .255], [.70, .15, .075, .05], [.82, .135, .085, .05], [.92, .06, .085, .075], [2, .36, .355, .34]];
const SEAM = [.012, .012, .013];
// The window beside the door: [from, to, bottom, top, depth, colour]. frame = colour of the bars. close: also joints and handles.
export function windowParts(width, odd, seed, bay, frame, close = true) {
  const door = odd ? .325 : width - 1.275, [x0, x1] = odd ? [door + .97, width - .205] : [.205, door - .02], out = [];
  if (x1 - x0 < .3) return out;
  if (!folds(width, seed, bay)) {
    const h = sample(seed, bay, 89), k = .88 + .24 * ((h * 23.7) % 1);
    return [[x0, x1, 0, .285, .08, PLINTH.find(c => h < c[0]).slice(1).map(v => v * k)]];
  }
  // An even number of leaves, so that one joint covers the middle post.
  const n = Math.max(2, 2 * Math.round((x1 - x0) / 1.4)), w = (x1 - x0) / n;
  out.push([x0, x1, 0, .065, .06, frame], [x0, x1, .235, .345, .06, frame], [x0, x1, 2.25, 2.385, .062, frame]);
  for (let i = 0; i <= n; i++) {
    const x = x0 + w * i, half = i && i < n ? .05 : .03, m = i === 0 ? x + half : i === n ? x - half : x;
    out.push([m - half, m + half, .065, 2.25, .056, frame]);
    if (close && i && i < n) out.push([x - .006, x + .006, .065, 2.25, .0575, SEAM]);
  }
  if (close) out.push([x0 + .06, x1 - .06, .065, .235, .024, frame.map(v => v * .72)], [x0 + w + .018, x0 + w + .036, .98, 1.14, .078, [.42, .42, .41]]);
  return out;
}

// The same rules as hR, bc and h1 in the shader.
export const isLobby = (seed, bay) => { const at = sample(seed, -23, 37) + bay * .618034; return at - Math.floor(at) >= LOBBY; };
// Way up to the other floors, or null: [from, to] of the doorway, its height, of the solid wall, middle of the floor board, glass door or open.
//   The same rules as stair, leaf, wellW, wellH and wallTo in the shader. height = height of the wall.
export const STAIR = .80;
export function stairOf(width, seed, bay, height = HEIGHT) {
  const at = sample(seed, -23, 37) + bay * .618034;
  if (!(at - Math.floor(at) >= STAIR) || height <= 4.1) return null;
  const odd = ((bay % 2) + 2) % 2 === 1, leaf = sample(seed, bay, 97) <= .45, wide = leaf ? .95 : 1.3, solid = width < 3.8 ? width : 2.4;
  const span = (a, b) => odd ? [a, b] : [width - b, width - a];
  return { well: span(.325, .325 + wide), tall: leaf ? 2.12 : 2.42, solid: span(0, solid), window: solid < width ? span(solid, width - .205) : null, board: span(.735 + wide, .735 + wide)[0], leaf };
}
// A real shop stands in this bay: its sign has its middle there. Only the first ten bays of a wall are told to the shader.
export const taken = (middle, width, index) => index >= 0 && index < 10 && middle >= 0 && middle < width;
// Boxes of a stair bay: [from, to, bottom, top, start, depth, colour].
export function stairParts(width, seed, bay, stair, frame, close = true) {
  const out = [], box = (x0, x1, y0, y1, d0, d, c) => out.push([x0, x1, y0, y1, d0, d, c]), { well: [a, b], tall, window: w, board: m } = stair;
  if (w) {
    box(w[0], w[1], 0, .285, 0, .06, [.2, .195, .185]); box(w[0], w[1], .295, .345, 0, .06, frame); box(w[0], w[1], 2.325, 2.385, 0, .055, frame); box(w[0], w[1], 2.93, 2.99, 0, .07, frame);
    for (const x of [w[0], w[1] - .045]) box(x, x + .045, .345, 2.93, 0, .045, frame);
  }
  if (!stair.leaf) {
    const steel = [.075, .08, .085];
    box(a - .03, a + .03, 0, tall, 0, .05, steel); box(b - .03, b + .03, 0, tall, 0, .05, steel); box(a - .03, b + .03, tall - .03, tall + .03, 0, .05, steel);
  }
  if (!close) return out;
  const edge = sample(seed, bay, 19) < .55 ? [.30, .305, .31] : [.10, .105, .112];
  for (const x of [m - .27, m + .25]) box(x, x + .02, 1.3, 2.04, 0, .035, edge);
  for (const y of [1.3, 2.02]) box(m - .25, m + .25, y, y + .02, 0, .035, edge);
  // Letter boxes, two rows of three, on about six in ten.
  const h = sample(seed, bay, 101);
  if (h < .6) {
    const c = h < .3 ? [.40, .41, .41] : h < .45 ? [.33, .30, .24] : [.13, .17, .16];
    box(m - .27, m + .27, .72, 1.14, 0, .13, c.map(v => v * .6));
    for (let i = 0; i < 6; i++) {
      const x = m - .26 + (i % 3) * .176, y = .735 + (i > 2 ? .2 : 0);
      box(x, x + .168, y, y + .19, .13, .012, c); box(x + .025, x + .143, y + .135, y + .155, .142, .003, SEAM);
    }
  }
  return out;
}
const PAINT = [[.18, .042, .048, .058], [.33, .095, .058, .036], [.48, .032, .058, .102], [.61, .034, .082, .060], [.72, .125, .048, .040], [.81, .068, .080, .060], [.88, .115, .090, .064], [2, .60, .57, .505]];
export function boardColor(seed, bay) {
  const h = sample(seed, bay, 19), k = .9 + .2 * ((h * 19.3) % 1);
  return PAINT.find(c => h < c[0]).slice(1).map(v => v * k);
}
// How far the front of an empty board stands off the wall, 10 to 18 cm.
export const boardDepth = (seed, bay) => .10 + .08 * sample(seed, bay, 53);

// What boardFace needs to know, hidden in the box colour: whole steps of 2 in red (finish, lamps, state, lit) and in green (seed).
//   finish: 0 folded sheets, 1 ribbed sheet, 2 upright slats, 3 light box. lamps: 0 none, 1 bar, 2 spots. state: 0 plain, 1 a word stands on it, 2 sign taken off.
export function boardCode(seed, bay, [r, g, b], state, lit) {
  const pale = sample(seed, bay, 19) >= .88, h = sample(seed, bay, 59), lamp = sample(seed, bay, 47);
  const finish = pale ? 3 : h < .5 ? 0 : h < .72 ? 1 : h < .88 ? 2 : 3, lamps = pale || lamp >= .45 ? 0 : lamp < .22 ? 1 : 2;
  return [r + 2 * (1 + finish + 4 * lamps + 12 * state + (lit ? 36 : 0)), g + 2 * Math.floor(sample(seed, bay, 61) * 250), b];
}
const VERTEX = `#include <color_vertex>
{
vec3 bdC=floor(vColor.rgb*.5);
vBdCode=vec2(bdC.r-1.,bdC.g);
vBdSize=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
vBd=vec3((position.xy+.5)*vBdSize,position.z);
if(bdC.r>.5)vColor.rgb-=2.*vec3(bdC.rg,0.);
}`;
const COLOR = `#include <color_fragment>
vec3 bdGlow=vec3(0.);
if(vBdCode.x>-.5){
vec2 p=vBd.xy,z=vBdSize,fw=max(vec2(.0005),fwidth(p));
float code=floor(vBdCode.x+.5),sd=vBdCode.y,lit=step(35.5,code);code-=36.*lit;
float state=floor(code/12.);code-=12.*state;
float lamps=floor(code/4.),fin=code-4.*lamps,aa=max(fw.x,fw.y);
if(vBd.z>.49){
vec3 c=diffuseColor.rgb;
vec2 q=min(p,z-p);
float seam=0.,edge=0.;
if(fin<.5){
// Sheets about 1.2 m wide, folded back at the joints. Thin metal is never quite flat.
float n=max(2.,floor(z.x/1.2+.5)),w=z.x/n,i=floor(p.x/w),x=p.x-(i+.5)*w;
seam=bdLine(abs(x)-w*.5,.007,fw.x);edge=bdLine(x+w*.5-.016,.007,fw.x);
c*=.93+.14*bdHash(i+sd)+.06*sin(x*5.+sd+p.y*3.);
}else if(fin<1.5){
float k=1.-smoothstep(.25,.8,fw.y*14.);
c*=1.+.20*k*sin(p.y*88.);
seam=bdLine(p.x-z.x*(.35+.3*bdHash(sd)),.005,fw.x);
}else if(fin<2.5){
float a=fract(p.x/.11),i=floor(p.x/.11),k=1.-smoothstep(.25,.8,fw.x/.11);
c*=.95+.10*bdHash(i+sd)*k;
c*=1.-.60*k*(1.-smoothstep(.06,.16,min(a,1.-a)));
}
// Folded rim, shade under the cap.
float rim=smoothstep(.028-aa,.028+aa,min(q.x,q.y));
seam=max(seam,bdLine(min(q.x,q.y)-.028,.004,aa));
c*=mix(1.16,1.,rim)*(.74+.26*smoothstep(.0,.13,z.y-p.y));
// Bleached film of dust, runs from the cap, dirt along the lower edge.
float a=p.x*7.+sd*3.7,run=mix(bdHash(floor(a)),bdHash(floor(a)+1.),smoothstep(0.,1.,fract(a)));
float b=p.x*31.+sd,fine=mix(bdHash(floor(b)),bdHash(floor(b)+1.),smoothstep(0.,1.,fract(b)));
fine=mix(fine,.5,smoothstep(.01,.04,fw.x));
float down=(z.y-p.y)/z.y,wear=.5+.5*bdHash(sd+7.);
float dirt=smoothstep(.42,.95,run*.65+fine*.5)*(1.-smoothstep(.15+.8*run,.4+.8*run,down));
// On dark paint a thin film of dust lets the colour through: weaker runs than on pale panels, in a lighter shade of the paint.
float pale=smoothstep(.10,.34,dot(c,vec3(.3,.59,.11)));
dirt=(.10+mix(.15,.34,pale)*dirt+.22*(1.-smoothstep(.0,.10,p.y))*(.4+fine))*wear;
if(state>1.5){
// The place of a sign that is gone: the paint under it kept its colour, the rest has faded.
vec2 m=vec2(z.x*(.29+.08*bdHash(sd+3.)),z.y*(.29+.05*bdHash(sd+4.))),o=p-z*.5;
o.x-=z.x*.05*(bdHash(sd+5.)-.5);
vec2 e=m-abs(o);
float in1=smoothstep(-aa,aa,min(e.x,e.y));
c=mix(mix(c,vec3(.235,.228,.21),.42),c*.86,in1);
dirt=max(dirt*(1.-.6*in1),.6*bdLine(min(e.x,e.y),.012,aa));
float k=max(2.,floor(m.x*2./.8+.5)),gap=m.x*2./k;
vec2 h=vec2((fract((o.x+m.x)/gap)-.5)*gap,abs(o.y)-m.y+.09);
float on=step(abs(o.x),m.x);
c=mix(c,vec3(.02),on*(1.-smoothstep(.013-aa,.013+aa,length(h)))*min(1.,.013/aa));
float below=(o.y>0.?m.y-.09-o.y:-m.y+.09-o.y);
c=mix(c,vec3(.15,.075,.035),.55*on*bdLine(h.x,.012,fw.x)*step(0.,below)*(1.-smoothstep(.05,.30,below)));
}
c=mix(c,mix(c*1.7+vec3(.024,.023,.021),vec3(.185,.176,.16),pale),clamp(dirt,0.,.75));
c*=1.-.72*seam;c+=c*.45*edge;
diffuseColor.rgb=c;
float dark=smoothstep(.3,.95,uBdNight),top=z.y-p.y;
if(state>.5&&state<1.5){
vec2 o=(p-z*.5)/vec2(.95,.34);
bdGlow+=vec3(1.,.95,.86)*(c*.5+.012)*.55*exp(-dot(o,o));
}
if(lit>.5){
if(fin>2.5)bdGlow+=c*vec3(1.,.95,.86)*(state<1.5?mix(.35,.74,step(.25,vColor.r)):0.)*rim*(.80+.20*cos((p.y/z.y-.5)*3.))*(.94+.06*sin(p.x*5.2));
if(lamps>.5&&state<1.5){
float n=lamps>1.5?max(2.,floor((z.x+.06)/1.4+.5)):1.,w=z.x/n,x=(fract(p.x/w)-.5)*w;
if(lamps<1.5)x=max(0.,abs(x)-z.x*.33);
float wide=.17+.50*top;
bdGlow+=vec3(1.,.83,.62)*(c*1.5+.022)*exp(-x*x/(wide*wide))*smoothstep(-.02,.10,top)/(1.+3.2*top*top)*1.25;
}
}
bdGlow*=dark;
}
// Street light and sky glow on the closed boards too, a little under what the shop walls get (their uFacadeFill is .03 at night).
bdGlow+=.03*smoothstep(.5,.95,uBdNight)*vec3(1.5,1.6,1.9)*(.35+2.4*diffuseColor.rgb);
}`;
const HEAD = `varying vec3 vBd;
varying vec2 vBdSize;
flat varying vec2 vBdCode;
`;
// The box material with the drawn board faces. night = the uniform of the walls, 0 by day, 1 at night.
export function boardFace(shader, night) {
  shader.uniforms.uBdNight = night;
  shader.vertexShader = HEAD + shader.vertexShader.replace('#include <color_vertex>', VERTEX);
  shader.fragmentShader = HEAD + `uniform float uBdNight;
float bdHash(float n){return fract(sin(mod(n,289.)*12.9898)*4375.5453);}
float bdLine(float d,float r,float aa){return (1.-smoothstep(max(0.,r-aa),r+aa,abs(d)))*min(1.,r/aa);}
` + shader.fragmentShader.replace('#include <color_fragment>', COLOR)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=bdGlow;');
}

// The left edge of the glass door in a bay, metres from the start of the bay. The leaf is .95 wide.
const leaf = (width, bay) => ((bay % 2) + 2) % 2 === 1 ? .325 : width - 1.275;
// Boxes above and below the window of one bay: [from, to, bottom, top, start, depth, colour]. start = gap to the wall.
//   signs: [from, to, bottom, top] of the real signs on this bay. They keep the space in front of the painted board.
//   close: also the small parts. porch: a modelled main entrance stands here.
export function boardParts(width, seed, bay, signs = [], close = true, porch = false, stair = null) {
  const out = [], pad = margin(width), a = pad - .03, b = width - pad + .03, [low, high] = BOARD;
  const box = (x0, x1, y0, y1, d0, d, c) => { if (x1 - x0 > .01) out.push([x0, x1, y0, y1, d0, d, c]); };
  const door = leaf(width, bay), h1 = sample(seed, bay, 7);
  if (stair) box(stair.well[0] - .08, stair.well[1] + .08, -.12, .02, 0, .30, [.27, .262, .245]);
  else if (close && !porch) box(door - .1, door + 1.05, -.12, .035, 0, .30, [.27, .262, .245]);
  if (!signs.length && isLobby(seed, bay)) {
    const stone = [[.19, .35], [.185, .33], [.172, .293]].map(([p, q]) => p + (q - p) * h1);
    box(0, width, 4.09, 4.2, 0, .09, stone);
    box(0, width, 3.06, 3.12, 0, .06, stone.map(v => v * .8));
    if (stair) box(Math.max(.05, stair.well[0] - .2), Math.min(width - .05, stair.well[1] + .2), 2.985, 3.06, 0, .6, [.17, .175, .18]);
    else if (!porch) box(Math.max(.05, door - .3), Math.min(width - .05, door + 1.25), 2.985, 3.06, 0, .8, [.17, .175, .18]);
    return out;
  }
  const depth = signs.length ? .17 : boardDepth(seed, bay), metal = h1 < .45 ? [.30, .305, .31] : h1 < .8 ? [.10, .105, .112] : [.23, .19, .145];
  const top = Math.max(high, ...signs.map(s => s[3] + .01)), bottom = Math.min(low, ...signs.map(s => s[2] - .01));
  if (top < 4.17) box(a, b, top, top + .035, 0, depth + .035, metal);
  if (bottom > 3.05) box(a, b, bottom - .035, bottom, 0, depth + .02, metal);
  if (signs.length) return out;
  const paint = boardColor(seed, bay);
  box(pad, width - pad, low, high, 0, depth, paint);
  const lamp = sample(seed, bay, 47), black = [.035, .036, .038], room = b - a;
  if (!close || room < 1.8 || sample(seed, bay, 19) >= .88 || lamp >= .45) return out;
  if (lamp < .22) {
    const w = room * .36, m = width / 2;
    for (const x of [m - w * .7, m + w * .7]) box(x - .014, x + .014, 4.125, 4.153, 0, .44, black);
    box(m - w, m + w, 4.085, 4.135, .39, .07, black);
  } else {
    const n = Math.max(2, Math.round(room / 1.4));
    for (let i = 0; i < n; i++) {
      const x = a + room * (i + .5) / n;
      box(x - .013, x + .013, 4.15, 4.176, 0, .47, black);
      box(x - .085, x + .085, 4.075, 4.15, .36, .17, black);
    }
  }
  return out;
}

// The plate that stands out from a converted front: arm and board, in the layout of boardParts.
export function plateParts(width, bay, look) {
  if (!look?.name) return [];
  const x = PLATE.at(width, bay), { y, h, w, gap } = PLATE, black = [.035, .036, .038];
  return [[x - .012, x + .012, y + h - .02, y + h + .01, .04, gap + w - .02, black], [x - .02, x + .02, y, y + h - .03, .04 + gap, w, look.pale ? [.55, .53, .48] : black]];
}

export function createShopFrames({ THREE }, scene) {
  const Q = new URLSearchParams(globalThis.location?.search), game = () => globalThis.__game;
  if (Q.get('relief') === '0') return { dispose() {} };
  const clock = createShopClock();
  const stats = globalThis.__shopFrames = { bays: 0, bars: 0, boards: 0, budget: 1.5, longest: 0, busy: false };
  const set = createBoxSet(THREE, scene, 'shop-frames', MAX, {
    roughness: .42, metalness: .35, customProgramCacheKey: () => 'shop-boards-2',
    onBeforeCompile: shader => boardFace(shader, game()?.streamer?.relief?.night || { value: 0 }),
  });
  let job = null, key = '', raf = 0, dead = false, wait = 0, current, hours, fitted = 0;
  const entrance = gwanakEntrance(shopFronts);
  let flight = null, reduced = false, landings = [];
  // Frame assembly is time-sliced. On a late district load, retire the
  // old landing and bars of that bay as soon as its new glass is visible.
  const listeners = globalThis.__storefrontsChanged ||= new Set();
  function clearSills() {
    const front = globalThis.__storefronts;
    if (!front?.sills?.size) return;
    let cut = 0;
    for (const range of landings) {
      const [x, z, a, b] = range;
      if (a >= b) continue;
      if (front.sillAt(x, z)) {
        set.cut(a - cut, b - cut); cut += b - a;
        range[2] = range[3] = 0;
      } else { range[2] -= cut; range[3] -= cut; }
    }
  }
  listeners.add(clearSills);

  // shop walls of the loaded chunks around the camera. A chunk being replaced still shows its old walls.
  function walls(tiles, x, z) {
    const out = [];
    for (const e of tiles.values()) {
      if (Math.abs(x - (e.tx + .5) * 500) > 300 + RANGE || Math.abs(z - (e.tz + .5) * 500) > 300 + RANGE) continue;
      const g = (e.waiting ? e.back : e)?.group?.userData.shopGeo;
      if (g) out.push(g);
    }
    return out;
  }
  // Signs near the camera, in the layout of the street signs' userData.rects, and the main entrances.
  function signsNear(tiles, x, z) {
    const rects = [], porches = [], sources = [];
    let rev = '';
    for (const e of tiles.values()) {
      if (Math.abs(x - (e.tx + .5) * 500) > 300 + RANGE || Math.abs(z - (e.tz + .5) * 500) > 300 + RANGE) continue;
      const shown = e.waiting ? e.back : e, mesh = shown?.signMesh;
      const r = mesh?.userData.rects;
      rev += '|' + (mesh?.id || 0) + ':' + (r?.length || 0);
      sources.push([e.tx + ',' + e.tz, shown, mesh]);
      if (r) rects.push(r);
      const blds = game().streamer.collider?.byChunk?.get(e.tx + ',' + e.tz);
      if (blds) porches.push(blds);
    }
    const floor = globalThis.__floorSigns; // trade words, see shop-words.js
    const current = () => sources.every(([id, shown, mesh]) => {
      const tile = tiles.get(id);
      return (tile?.waiting ? tile.back : tile) === shown && shown?.signMesh === mesh;
    });
    return { rects, porches, current, words: floor?.rects || [], rev: rev + '|' + (floor?.rev || 0) };
  }
  function* build(px, pz, geos, night, rate, { rects, porches, words }) {
    const bays = [], signs = [], doors = [], named = [], reach = RANGE + 12;
    for (const r of rects) {
      for (let i = 0; i < r.length; i += 7) if (Math.abs(r[i] - px) < reach && Math.abs(r[i + 1] - pz) < reach) signs.push(r.slice(i, i + 7));
      yield;
    }
    for (let i = 0; i < words.length; i += 7) if (Math.abs(words[i] - px) < reach && Math.abs(words[i + 1] - pz) < reach) named.push(words.slice(i, i + 7));
    yield;
    for (const blds of porches) {
      for (const { porch: p } of blds) if (p && Math.abs(p[0] - px) < reach && Math.abs(p[1] - pz) < reach) doors.push(p);
      yield;
    }
    for (const g of geos) {
      const { position, normal, uv } = g.attributes, cafe = g.userData?.cafe, open = g.userData?.open, garage = g.userData?.garage; // convenience stores, see putRoom in src/signs.js
      if (!position?.array?.length || !normal?.array?.length || !uv?.array?.length) continue;
      for (const f of shopFronts(position.array, normal.array, uv.array, px, pz)) {
        // fronts that face away are hidden by their own building
        if ((px - f[0]) * f[4] + (pz - f[1]) * f[5] < -STEP) continue;
        for (let i = 0; i < f[11]; i++) {
          const mid = (i + .5) * f[8], d = Math.hypot(f[0] + f[2] * mid - px, f[1] + f[3] * mid - pz);
          if (d < RANGE) bays.push([d, f, i, open, cafe, garage, g.userData?.hours]);
        }
      }
      yield;
    }
    bays.sort((a, b) => a[0] - b[0]);
    const worded = (f, i) => {
      const [x, z, rx, rz, nx, nz, y, height, width] = f, ky = height / HEIGHT, m = (i + .5) * width;
      return named.some(r => {
        const dx = r[0] - x, dz = r[1] - z;
        return Math.abs(dx * rx + dz * rz - m) < width / 2 && Math.abs(dx * nx + dz * nz) < 1.2 && r[5] * nx + r[6] * nz > .9 && r[2] < y + BOARD[1] * ky && r[3] > y + BOARD[0] * ky;
      });
    };
    // No word on any board near the camera: they are still loading, so no board counts as one whose sign was taken off.
    const loaded = bays.some(([, f, i]) => worded(f, i) && !isLobby(f[12], f[9] + i * f[10]));
    yield;
    const list = boxList(), styled = globalThis.__storefronts, runs = [];
    const ways = [];          // doors of open shops: x, z, and the way out (interact/shopkeeper.js)
    // Shared steps go in first: they must survive the parts budget.
    flight?.draw(list, true);
    let count = 0, boards = 0, steps = list.count;
    const H = game().heightAt;
    for (const [d, f, i, open, cafe, garage, hours] of bays) {
      const [x, z, rx, rz, nx, nz, y, height, width, first, dir, , seed, , , start] = f, bay = first + i * dir;
      const ky = height / HEIGHT, light = sample(seed, bay, 31) >= .61, s = i * width, own = [];
      let real = false;
      for (const r of signs) {
        const dx = r[0] - x, dz = r[1] - z, t = dx * rx + dz * rz - s;
        if (t + r[4] < .1 || t - r[4] > width - .1 || Math.abs(dx * nx + dz * nz) > 1.2 || r[5] * nx + r[6] * nz < .9) continue;
        const y0 = (r[2] - y) / ky, y1 = (r[3] - y) / ky;
        if (y1 > 3.1 && y0 < 4.15) { own.push([t - r[4], t + r[4], y0, y1]); real ||= taken(t, width, bay - start); }
      }
      const cx = x + rx * (s + width / 2), cz = z + rz * (s + width / 2), porch = doors.some(p => Math.hypot(p[0] - cx, p[1] - cz) < p[2] + width / 2);
      const shared = flight && i >= 2 && gwanakWall(x, z, nx, nz, width, f[11], y);
      const stair = porch || real || shared && styled?.owns(cx, cz) ? null : stairOf(width, seed, bay, height), look = cafe?.get(bayKey(f, i)), plain = look !== undefined;
      if (styled?.guest?.at(cx, cz)) continue; // fitted out down to the ground (motels.js)
      const metal = look?.wood ? [.17, .092, .048] : light && !look ? [.30, .29, .27] : [.052, .058, .064];
      const begin = list.count;
      let run;
      // Doors that hang above the pavement of a slope get steps.
      const climb = stair => {
        if (porch || !H || shared) return;
        const from = stair ? stair.well[0] : leaf(width, bay), to = stair ? stair.well[1] : from + .95;
        const m = s + from + .475, offset = list.count;
        if (!stair && styled?.sillAt?.(x + rx * m, z + rz * m)) return;
        if (!stair && styled?.thresholds?.length) {
          if (styled.thresholds.some(t => Math.hypot(t.x - x - rx * m, t.z - z - rz * m) < .02)) return;
        }
        let left = Infinity, right = -Infinity;
        for (const [x0, x1, y0, y1, d0, depth, [r, g, b], lift] of doorSteps(s + from, s + to, (t, o) => H(x + rx * t + nx * o, z + rz * t + nz * o) - y, d < CLOSE)) {
          const t = (x0 + x1) / 2;
          list.add(x + rx * t + nx * d0, y + (y0 + y1) / 2, z + rz * t + nz * d0, rx, rz, nx, nz, x1 - x0, y1 - y0, depth, r, g, b, lift);
          left = Math.min(left, x0 - m);
          right = Math.max(right, x1 - m);
          steps++;
        }
        if (!stair && list.count > offset) {
          run = [x + rx * m, z + rz * m, begin, list.count, rx, rz, left, right];
          runs.push(run);
        }
      };
      // This shop has a front of its own (storefronts.js): only the steps and the way out of its door are needed here.
      if (!stair && styled?.owns(cx, cz)) {
        if (list.count + 12 > MAX) break;
        climb(null);
        if (!porch && !shopShut(f, i, night, rate, open, hours)) { const t = s + leaf(width, bay) + .475; ways.push(x + rx * t, z + rz * t, nx, nz); }
        continue;
      }
      let parts = boardParts(width, seed, bay, own, d < CLOSE, porch, stair);
      const work = garage?.has(bayKey(f, i));
      if (work) parts = parts.filter(p => p[2] > 3.1);
      if (plain) parts = [...parts.filter(p => p[3] < 3.1), ...plateParts(width, bay, look)]; // brick instead of board, caps and lamps
      if (stair) parts.push(...stairParts(width, seed, bay, stair, metal, d < CLOSE));
      if (list.count + parts.length > MAX) break;
      const shut = shopShut(f, i, night, rate, open, hours);
      const board = parts.find(p => p[2] === BOARD[0] && p[3] === BOARD[1] && !p[4]);
      if (board) {
        board[6] = boardCode(seed, bay, board[6], worded(f, i) ? 1 : loaded ? 2 : 0, !shut);
      }
      for (const [x0, x1, y0, y1, d0, depth, [r, g, b]] of parts) {
        const t = s + (x0 + x1) / 2;
        list.add(x + rx * t + nx * d0, y + (y0 + y1) / 2 * ky, z + rz * t + nz * d0, rx, rz, nx, nz, x1 - x0, (y1 - y0) * ky, depth, r, g, b);
      }
      boards++;
      if (work) { ways.push(cx, cz, nx, nz); continue; }
      climb(stair);
      if (stair) { count++; continue; }
      if (shut) continue;
      if (!porch) { const t = s + leaf(width, bay) + .475; ways.push(x + rx * t, z + rz * t, nx, nz); }
      const bars = bayBars(width, ((bay % 2) + 2) % 2 === 1);
      if (list.count + bars.length > MAX) break;
      for (const [x0, x1, y0, y1, depth, tone] of bars) {
        const t = s + (x0 + x1) / 2, [r, g, b] = metal.map(v => v + (.42 - v) * tone * (look ? .15 : 1));
        list.add(x + rx * t, y + (y0 + y1) / 2 * ky, z + rz * t, rx, rz, nx, nz, x1 - x0, (y1 - y0) * ky, depth, r, g, b);
      }
      const glass = windowParts(width, ((bay % 2) + 2) % 2 === 1, seed, bay, metal, d < CLOSE);
      if (list.count + glass.length > MAX) break;
      for (const [x0, x1, y0, y1, depth, [r, g, b]] of glass) {
        const t = s + (x0 + x1) / 2;
        list.add(x + rx * t, y + (y0 + y1) / 2 * ky, z + rz * t, rx, rz, nx, nz, x1 - x0, (y1 - y0) * ky, depth, r, g, b);
      }
      if (run) run[3] = list.count;
      if (!(++count & 7)) yield;
    }
    return { list, count, boards, steps, ways, runs };
  }
  function tick(budget = stats.budget) {
    const g = game(), st = g?.streamer;
    if (dead || !st?.relief || !g.camera) return;
    clock(g);
    const low = partsOff(g, Q.get('relief')), next = entrance.read(g);
    if (next !== flight || reduced !== low) {
      flight = next; reduced = low; current = job = null; key = ''; wait = 10;
      if (low) {
        landings = [];
        // Reduced mode skips the door scan. Release the old street's
        // positions so shopFor can use its normal sign-based fallback.
        if (g.scene) { g.scene.userData.shopDoors = []; g.scene.userData.shopStepRuns = landings; }
        // Real stairs remain walkable on a phone. All ordinary trim stays off.
        if (flight) {
          const list = boxList(); flight.draw(list, false); set.show(list);
        } else set.hide();
        entrance.show(flight, st.collider);
      }
    }
    if (low) return;
    // A fitted front can arrive while the ordinary frames are half built.
    // Recheck the affected bays before showing boards over the new glass.
    const rev = globalThis.__storefronts?.rev || 0;
    if (fitted !== rev) {
      fitted = rev; current = job = null; key = ''; wait = 10;
    }
    const { x, z } = g.camera.position;
    if (!job && ++wait >= 10) {
      wait = 0;
      const dark = st.relief.night?.value ?? 0, rate = st.windowRates?.[3] ?? 1, geos = walls(st.relief.tiles, x, z), near = signsNear(st.relief.tiles, x, z);
      const k = [Math.round(x / STEP), Math.round(z / STEP), shutterKey(dark, rate), st.relief.hoursRevision, near.rev, rev, ...geos.map(o => o.id + (o.userData.cafe?.size ? 'c' : '') + (o.userData.garage?.size ? 'g' : ''))].join();
      if (k !== key) { key = k; stats.longest = 0; job = build(x, z, geos, dark, rate, near); current = near.current; hours = st.relief.hoursRevision; }
    }
    // Retiring a visible tile can change its doors, signs and shutter
    // positions between two slices of the generator. Restart on new data.
    if (job && (hours !== st.relief.hoursRevision || !current())) {
      current = job = null; key = ''; wait = 10;
    }
    stats.busy = !!job;
    if (!job) return;
    const t0 = performance.now();
    do { const r = job.next(); if (r.done) { landings = r.value.runs; set.show(r.value.list); entrance.show(flight, st.collider); if (g.scene) { g.scene.userData.shopDoors = r.value.ways; g.scene.userData.shopStepRuns = landings; } stats.bays = r.value.count; stats.boards = r.value.boards; stats.steps = r.value.steps; stats.bars = r.value.list.count; current = job = null; stats.busy = false; break; } } while (performance.now() - t0 < budget);
    stats.longest = Math.max(stats.longest, performance.now() - t0);
  }
  stats.tick = tick;
  const loop = () => { if (dead) return; raf = nextTurn(loop); tick(); };
  if (typeof requestAnimationFrame === 'function') raf = nextTurn(loop);
  return { tick, dispose() { dead = true;
    const data = game()?.scene?.userData;
    if (data?.shopStepRuns === landings) delete data.shopStepRuns;
    listeners.delete(clearSills); dropTurn(raf); entrance.show(null); set.dispose(); } };
}
