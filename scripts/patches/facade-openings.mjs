// Cut the window openings out of the near walls. public/props-ext/facade-relief.js puts real glass, reveals, frames and sills there.
// Baked with the other wall sections: node scripts/patches/exterior-finishes.mjs. No runtime patching.

function insert(pair, id, anchor, code) {
  const start = '/* ' + id + ' */', end = '/* /' + id + ' */';
  const part = start + '\n' + code.trim().replace(/^ +/gm, '') + '\n' + end;
  const s = pair[1], a = s.indexOf(start), b = s.indexOf(end);
  if (a >= 0 && b > a) pair[1] = s.slice(0, a) + part + s.slice(b + end.length);
  else {
    const i = s.indexOf(anchor);
    if (i < 0 || s.indexOf(anchor, i + 1) >= 0) throw Error('Expected one anchor for ' + id);
    pair[1] = s.slice(0, i + anchor.length) + '\n' + part + '\n' + s.slice(i + anchor.length).trimStart();
  }
}

export function applyFacadeOpenings(wall) {
// One bit per 32 m cell, repeating every 512 m. uReliefAt is the camera position the bits were
// set for: a teleport must not reuse them 512 m away.
// The define belongs to the material that draws the parts, which must not cut its own glass.
insert(wall[0], 'relief cells', '#define S smoothstep', `
#ifndef FACADE_RELIEF
uniform highp uvec4 uRelief[2];
uniform highp vec2 uReliefAt;
bool reliefCell(vec2 cell){
  vec2 d=(cell+.5)*32.-uReliefAt;
  if(dot(d,d)>28900.)return false;
  ivec2 c=ivec2(cell)&15;
  int i=c.y*16+c.x;
  return ((uRelief[i>>7][(i>>5)&3]>>uint(i&31))&1u)!=0u;
}
#endif
`);
// A wall is plain up to 1 m above the ground (the stone foot). Where the ground lies high against it, that line cut the lowest
// windows to slivers of glass along the whole wall. A window that keeps less than half its height is left out (hidden in facade-relief.js).
// On a slope the lower edge of a window is level, 1 m above the highest ground of its bay (foot in facade-relief.js), not cut at a slant.
// Ground and storey height come from the slopes of height over the wall coordinates, measured at the middle of the bay.
insert(wall[1], 'buried windows', 'float gMk=0.,shd=1.;', `
#ifndef FACADE_RELIEF
if(vR01D<4.5&&vR01D>-9.){
float g=vR01L.y-vR01D,ux=dFdx(vMapUv.x),uy=dFdy(vMapUv.x),vx=dFdx(vMapUv.y),vy=dFdy(vMapUv.y);
float along=(dFdx(g)*ux+dFdy(g)*uy)/max(1e-12,ux*ux+uy*uy),storey=(dFdx(vR01L.y)*vx+dFdy(vR01L.y)*vy)/max(1e-12,vx*vx+vy*vy);
vec2 pane=wA==0?vec2(.16,.90):wA==1?vec2(.23,.80):wA==2?vec2(.24,.79):wA==3?vec2(.41,.82):wA==4?vec2(.23,.79):wA==5?vec2(.20,.84):wA==6?vec2(.24,.76):vec2(.24,.92);
if(vR01D+(pane.y-wFu.y)*storey-along*(.5-wFu.x)<1.+.5*((pane.y-pane.x)*storey+abs(along))||vR01D-max(-along*wFu.x,along*(1.-wFu.x))<1.)wFu=vec2(.5,.12);
}
#endif
`);
insert(wall[1], 'relief openings', 'float span=lintel-sill;', `
#ifndef FACADE_RELIEF
if(isR<.5&&fl<12.&&wFc>.5&&vR01D>1.&&edgeX>frame&&wFu.y>sill&&wFu.y<lintel&&reliefCell(floor(vR01W.xz*.03125))){discard;return;}
#endif
`);
// Brick windows had a black metal strip over them. Red brick houses here have a weathered stone or concrete head.
  wall[1][1] = wall[1][1].replaceAll('vec3(.06,.065,.072),lnt)', 'vec3(.27,.245,.215),lnt)').replaceAll('vec3(.4,.385,.36),lnt)', 'vec3(.27,.245,.215),lnt)').replace('wRg=mix(.9,.42,lnt);wMt=mix(.02,.34,lnt);', 'wRg=.9;wMt=.02;');
  // The roof edge is finished like the wall below it (same limits as wA there), not in its pale base colour.
  // Metal floor strips share this path and are darker. They stay dark metal.
  // Cool strips sum to 1.06 at most, cool walls start at 1.10 on their shaded sides.
  insert(wall[1], 'roof edge', 'else{diffuseColor.rgb*=(.95+.1*pxH(wB+3.1))*(.96+.08*pxH(floor(vec2(wU,vR01W.y)*6.)));', `
#ifdef FACADE_RELIEF
// Heads and sills of brick windows: one piece of cast stone, no tile or brick pattern. So are all parts that are not brick.
if(abs(vColor.r-.27)+abs(vColor.b-.215)<.004||(vColor.r-vColor.b)<.125*(vColor.r+vColor.g+vColor.b))poured=1.;
#endif
if(vR01D>9000.){
vec3 eB=vColor.rgb,eC=eB;
float eS=eB.r+eB.g+eB.b,eH=(eB.r-eB.b)/max(eS,1e-4);
wA=eH<-.055?0:eH<.018?5:eH<.048?3:eH<.088?1:eH<.125?2:4;
if(eS<(wA==0?1.07:1.25))diffuseColor.rgb*=wA==0?.42:1.;
else if(wA!=4){
float eA=.5;
// The reveals of the drawn windows already carry the finished colour.
#ifndef FACADE_RELIEF
if(wA==3)eC*=vec3(.96,.95,.92);
else{
vec4 eF=wA==0?claddingOf(eB):finishOf(eB);
eC=eF.rgb;
eA=eF.a;
}
#endif
diffuseColor.rgb=eC*(.94+.08*pxH(vec2(floor(wU*1.4),wB.x)));
wRg=wA==3||eA>1.5?.84:mix(.74,.42,min(eA,1.));
wMt=eA>1.5?0.:.24*step(.9,eA);
// The same slabs, tiles or sheets as on the wall below. Reveals, sills and copings are single pieces.
#ifdef FACADE_RELIEF
poured=1.;
#else
if(wA!=3&&wA!=0){
wKind=eA;
wBk=eC;
if(eA<.3&&uR01Fac>.5)wQt=1.;
}
#endif
}
}
`);
  // Real reveals replace the painted parallax on the recessed panes.
insert(wall[1], 'relief panes', 'vec2 inset=wFu-slope*(wA==0?.023:.046);', `
#ifdef FACADE_RELIEF
inset=wFu;
#endif
`);
}
