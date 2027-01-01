// [BLDG-C] Snow weather view (gpu-a shots-1214-g, Gangneung Gyo-dong 14 h, 2026-12-11 snow):
// 1. Sky ink stain: in every 90 degree cut a dark navy patch with soft edges sits in the east sky, with "stars" in it (the falling
//    snowflakes seen against it). Cause: under rain or snow env.setOvercast (o = 0.95) lowers rayleigh to 0.6 and raises turbidity, and
//    skyFrag only desaturates the sky by uOvc * 0.85. The cloud layer (coverage 0.93) keeps gaps, and through them the clear sky, dark
//    and blue at high elevation (about 38,44,58 sRGB next to about 200 grey cloud, JS port of three Sky.js), becomes a slate navy hole.
//    Fix (skyFrag): the overcast grey keeps at least luminance 1.0 times daylight (smoothstep(-.08,.3,sun y), so 0 at night) under strong
//    overcast (smoothstep(.3,.9,uOvc)): the gaps read as overcast grey (about 170 to 178 sRGB) among the cloud (about 190 to 210).
//    It only lifts (max), light overcast (rain starting, o < 0.3) and night are unchanged. Also used by the env map sky (same string).
// 2. Snow cover makes roads, pavement and crossings one white slab (37.7540,128.9005, 180 and 270 degrees): lanes and kerbs
//    invisible, no tyre tracks or clearing. Fix (road[1][1] snow masks rdSn; slush darkening rdSl already follows 1 - rdSn):
//    - carriageway (code >= 10): the white band along the road edge stops 0.35 m short of the kerb (a cleared wet gutter line marks the
//      kerb), and snow over lane paint is cut by 60 % (lanes stay readable);
//    - painted junction marks (det 2): the same gutter gap;
//    - local and mid distance roads (det 0, no paint): a trodden centre band (half width about 0.9 to 2 m, edge broken by noise) and two
//      darker tyre tracks 0.85 m either side of the centre; paths (det above 0.005) keep full cover;
//    - pavement (det 1): the kerb edge stones (0.2 m) 60 % cleared, tactile strip 45 % cleared (swept along the kerb);
//    - kerb (det -1): top cover halved, the granite stays visible beside white pavement.
//    All amounts are estimates (no survey of Korean snow clearing); tuned by a gpu-a A/B.
// Use: node scripts/patches/snow-view.mjs (fails, writing nothing, if a target is not found exactly once or it is already applied)
import fs from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url), raw = fs.readFileSync(P, 'utf8'), J = JSON.parse(raw);
if (raw !== JSON.stringify(J)) throw new Error('streamer-shaders.json is not in JSON.stringify form');
if (J.skyFrag.includes('float oL=') || J.road[1][1].includes('rdTk=')) { console.error('snow-view: already applied'); process.exit(1); }
const E = [
  ['skyFrag', 'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11)))*vec3(.97,1.,1.04),uOvc*.85);',
    '{float oL=max(dot(gl_FragColor.rgb,vec3(.3,.59,.11)),smoothstep(-.08,.3,vSunDirection.y)*smoothstep(.3,.9,uOvc));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(oL)*vec3(.97,1.,1.04),uOvc*.85);}'],
  ['road', 'rdSn=max(S(hw-1.35,hw-.15,absA)*(isRbt>.5?1.:S(.6,3.,jDist)),(1.-wt)*S(.45,.8,mac)*.35);',
    'rdSn=max(S(hw-1.35,hw-.55,absA)*(1.-S(hw-.4,hw-.2,absA))*(isRbt>.5?1.:S(.6,3.,jDist)),(1.-wt)*S(.45,.8,mac)*.35)*(1.-.6*anyP);'],
  ['road', 'rdSn=S(hw-1.35,hw-.15,abs(ac));}', 'rdSn=S(hw-1.35,hw-.55,abs(ac))*(1.-S(hw-.4,hw-.2,abs(ac)));}'],
  ['road', 'rdAsp=.7;rdSn=.75+.25*mac;',
    'rdAsp=.7;float rdCx=abs(vRdUv.x)*5.+(mac-.5)*.5,rdTk=1.-S(.12,.36,abs(rdCx-.85));rdSn=(.75+.25*mac)*(rdDet>.005?1.:clamp(1.-.45*(1.-S(.9,2.,rdCx))-.45*rdTk,0.,1.));'],
  ['road', 'rdAsp=.6;rdSn=.75+.25*mac;}', 'rdAsp=.6;rdSn=(.75+.25*mac)*(1.-.6*isEdge)*(1.-.45*isTac);}'],
  ['road', 'rdSn=S(.55,.9,ny);}', 'rdSn=S(.55,.9,ny)*.5;}'],
];
const get = k => (k === 'skyFrag' ? J.skyFrag : J.road[1][1]), set = (k, v) => (k === 'skyFrag' ? (J.skyFrag = v) : (J.road[1][1] = v));
for (const [k, a] of E) { const n = get(k).split(a).length - 1; if (n !== 1) { console.error(`snow-view: ${k}: target found ${n} times (want 1): ${a}`); process.exit(1); } }
for (const [k, a, b] of E) set(k, get(k).replace(a, b));
fs.writeFileSync(P, JSON.stringify(J));
console.log('snow-view: skyFrag overcast lift; road snow: gutter gap, paint 60 % clear, local road tracks, pavement kerb stones and tactile strip, kerb top half');
