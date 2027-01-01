// Joint-local coordinates keep the pattern on the hide during motion. In the
// static mesh the same varying carries metres in the park's reference frame.
export const grain = `
varying vec4 vPark;
float speck(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float grain(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+1.),f.x),f.y);
}
vec3 soil(vec3 colour,vec2 p){
    float fine=1.-smoothstep(.012,.1,length(fwidth(p)));
    float n=grain(p*1.32),grit=grain(p*11.);
    float patchiness=grain(p*.52)+.39*n+.18*grit;
    colour*=.5+.4*n+.26*grit+fine*.35*(grain(p*63.)-.5);
    colour=mix(colour,vec3(.17,.225,.072),.76*smoothstep(.87,1.22,patchiness));
    return colour;
}
`;
const hide = `
vec2 p=vPark.zy+vPark.x*vec2(.73,.44);
float detail=1.-smoothstep(.008,.04,length(fwidth(p)));
float n=grain(p*14.);
float fleck=grain(p*83.+n);
if(vPark.w>9.){
  diffuseColor.rgb=soil(diffuseColor.rgb,vPark.xz+vPark.y*vec2(.31,.81))*mix(.24,1.,smoothstep(11.,20.,vPark.w));
}else if(vPark.w>3.5){
  diffuseColor.rgb*=.73+.42*n+.14*detail*fleck;
}else if(vPark.w>2.5){
  float nose=smoothstep(1.87,2.16,vPark.z);
  float fold=vPark.y*61.+grain(p*6.)*mix(6.,1.1,nose)+.4*fleck;
  float crease=abs(sin(fold));
  diffuseColor.rgb*=.91+.145*grain(p*33.+n)+.065*grain(p*135.);
  diffuseColor.rgb+=vec3(.008,.006,.004)*max(0.,cos(fold))*(1.-nose);
  diffuseColor.rgb*=.83+.32*n+detail*(.32*(fleck-.5)-(.24+.39*nose)*(1.-smoothstep(0.,.56,crease)));
} else if(vPark.w>1.5){
  diffuseColor.rgb*=1.-.78*smoothstep(.58,.7,grain(vPark.xz*16.+vPark.y*3.))*smoothstep(.04,.14,vPark.y);
} else if(vPark.w>.5){
  float fur=grain(vec2(p.x*184.+p.y*98.+n,p.y*35.));
  diffuseColor.rgb*=.83+.27*n+.42*detail*(fur-.5);
  diffuseColor.rgb+=vec3(.008,.006,.004)*fleck;
}
`;
const land = `
vec2 p=vPark.xz+vPark.y*vec2(.31,.81);
float fine=1.-smoothstep(.012,.1,length(fwidth(p)));
if(vPark.w>9.5){
  // Creeping vines form ragged curtains with gaps between the leaves.
  vec2 leaf=vec2(vPark.x*.71+vPark.z,vPark.y);
  float clump=grain(leaf*vec2(4.,1.4));
  float blade=grain(leaf*vec2(21.,12.)+clump);
  if(clump*.43+blade*.57<.454)discard;
  diffuseColor.rgb*=.38+blade*blade+clump*.36;
}else if(vPark.w>8.5){
  // Greenhouse glazing, mullions and sky reflection.
  vec2 grid=vec2((vPark.x*.795-vPark.z*.606)*.83,vPark.y*.76);
  vec2 seam=abs(fract(grid)-.5);
  diffuseColor.rgb*=mix(1.,.45,smoothstep(.435,.5,max(seam.x,seam.y)));
  diffuseColor.rgb+=vec3(.13,.162,.19)*smoothstep(.55,.93,grain(p*.28));
}else if(vPark.w>7.5){
  vec2 wire=vPark.xz*5.;
  vec2 line=abs(fract(wire)-.5);
  if(min(line.x,line.y)>.042)discard;
}else if(vPark.w>5.5){
  bool timber=vPark.w>6.5;
  vec2 q=vec2(dot(vPark.xz,vec2(.903,.43)),dot(vPark.xz,vec2(-.43,.903)));
  vec2 tile=q*(timber?vec2(5.7,.32):vec2(1.73,3.46));
  tile.x+=.5*mod(floor(tile.y),2.);
  vec2 f=abs(fract(tile)-.5);
  float seam=max(f.x,f.y);
  float wear=smoothstep(.42,.496,seam)*(1.-smoothstep(.13,.67,length(fwidth(tile))));
  diffuseColor.rgb*=.83+.21*speck(floor(tile))+.09*grain(q*(timber?vec2(62.,1.6):vec2(27.)))-.34*wear;
}else if(vPark.w>4.5){
  // Tensioned steel net, including the visitor-facing bays.
  vec2 cell=vec2((vPark.x+vPark.z*.847)*7.,vPark.y*8.);
  vec2 line=abs(fract(cell)-.5);
  if(min(line.x,line.y)>.039)discard;
}else if(vPark.w>3.5){
  vec2 rock=vec2(vPark.x*.47+vPark.z,vPark.y+vPark.z*.13);
  float fracture=grain(rock*vec2(2.,4.));
  float face=grain(rock*vec2(1.1,2.)+.35*fracture);
  float joints=abs(fract(rock.y*1.62+face*.68+.115*fracture)-.5);
  float crack=abs(grain(rock*vec2(3.6,1.2)+fracture*.67)-.5);
  diffuseColor.rgb*=.81+.205*grain(rock*6.)-.21*(1.-smoothstep(.0,.032,crack));
  diffuseColor.rgb*=.42+.65*face+.36*fracture+.45*(grain(rock*18.)-.37)
    -.24*(1.-smoothstep(.0,.072,joints))+.32*fine*(grain(rock*56.)-.5);
}else if(vPark.w>2.5){
  vec2 leaf=vPark.xy+vec2(.72,.49)*vPark.z;
  float mass=grain(leaf*2.);
  float leaves=grain(leaf*13.+mass*2.);
  float light=grain(leaf*29.+leaves);
  if(mass*.35+leaves*.4+light*.25<.315)discard;
  diffuseColor.rgb*=.26+.92*leaves*leaves+.82*light*light;
}else if(vPark.w>.5){
  float n=grain(p*1.32), grit=grain(p*11.);
  if(vPark.w>1.5){
    float crest=grain(p*vec2(6.,9.)+n+uParkTime*.43);
    diffuseColor.rgb*=.39+.51*n+.35*crest;
    diffuseColor.rgb+=vec3(.14,.21,.22)*smoothstep(.72,.86,crest)*fine;
  }else{
    diffuseColor.rgb=soil(diffuseColor.rgb,p);
  }
}
#ifdef USE_MAP
else if(vMapUv.y<.01){
#else
else{
#endif
  diffuseColor.rgb*=.78+.32*grain(p*4.)+.27*fine*(grain(p*47.)-.5);
}
`;

// The fourth colour byte stores a surface identifier, never transparency.
export function finish(material, animal, time) {
  material.customProgramCacheKey = () => (animal ? 'neungdong-hide' : 'neungdong-soil');
  material.onBeforeCompile = (s) => {
    if (!animal) s.uniforms.uParkTime = time;
    s.vertexShader =
      'varying vec4 vPark;\n' +
      s.vertexShader.replace(
        '#include <color_vertex>',
        `
      #include <color_vertex>
      vPark=vec4(${animal ? 'position/9000.' : '(modelMatrix*vec4(position,1.)).xyz-vec3(9200.,0.,2000.)'},color.a*255.);
      vColor.a=1.;
    `,
      );
    if (animal)
      s.vertexShader = s.vertexShader.replace(
        '#include <skinning_vertex>',
        `
      #include <skinning_vertex>
      if(vPark.w>9.)vPark.xyz=transformed-vec3(9200.,0.,2000.);
    `,
      );
    s.fragmentShader =
      grain +
      (animal ? '' : 'uniform float uParkTime;\n') +
      s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (animal ? hide : land));
  };
}
