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
insert(wall[1], 'relief openings', 'float span=lintel-sill;', `
#ifndef FACADE_RELIEF
if(isR<.5&&wFc>.5&&vR01D>1.&&edgeX>frame&&wFu.y>sill&&wFu.y<lintel&&reliefCell(floor(vR01W.xz*.03125))){discard;return;}
#endif
`);
// Brick windows had a black metal strip over them. Red brick houses here have a weathered stone or concrete head.
  wall[1][1] = wall[1][1].replaceAll('vec3(.06,.065,.072),lnt)', 'vec3(.27,.245,.215),lnt)').replaceAll('vec3(.4,.385,.36),lnt)', 'vec3(.27,.245,.215),lnt)').replace('wRg=mix(.9,.42,lnt);wMt=mix(.02,.34,lnt);', 'wRg=.9;wMt=.02;');
  // The roof edge above a dark curtain wall is clad like the wall, not in its pale base colour.
  // Metal floor strips share this path and are darker. They stay dark metal.
  insert(wall[1], 'roof edge', 'else{diffuseColor.rgb*=(.95+.1*pxH(wB+3.1))*(.96+.08*pxH(floor(vec2(wU,vR01W.y)*6.)));', `
if(vR01D>9000.&&vColor.r-vColor.b<-.055*(vColor.r+vColor.g+vColor.b))diffuseColor.rgb*=vColor.r+vColor.g+vColor.b<1.25?vec3(.42):claddingOf(vColor.rgb).rgb/max(vColor.rgb,vec3(.02));
`);
  // Real reveals replace the painted parallax on the recessed panes.
insert(wall[1], 'relief panes', 'vec2 inset=wFu-slope*(wA==0?.023:.046);', `
#ifdef FACADE_RELIEF
inset=wFu;
#endif
`);
}
