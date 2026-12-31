import { indexCorners } from './indexed.js';
import { grain } from './finish.js';

// Room-local metres keep mortar, reflections and the waterline stable across turns.
const detail = `
vec3 h=vPark.xyz;
vec2 p=h.xz+h.y*vec2(.56,.87);
float type=vPark.w;
float grit=grain(p*57.);
float shade=.86+.2*grit+.13*grain(p*7.);
if(type>36.5){
  float bark=grain(h.zy*vec2(9.,181.)+2.*grain(h.xy*10.));
  diffuseColor.rgb*=.51+.56*bark+.36*grit;
}else if(type>35.5){
  float d=min(length((h.xz-vec2(6.,7.))*vec2(2.4,1.72)),length((h.xz-vec2(6.,-10.))*vec2(4.,2.9)));
  d=min(d,min(length((h.xz-vec2(6.,-1.))*vec2(1.8,1.42)),length((h.xz-vec2(6.22,-2.42))*vec2(2.,1.54))));
  diffuseColor.rgb*= (.6+.32*grain(p*8.)+.32*grit)*(.37+.63*smoothstep(.1,1.,d));
}else if(type>34.5){
  float shine=pow(abs(sin(h.z*27.)),16.);
  diffuseColor.rgb+=vec3(.37)*shine+.054*grain(p*18.);
}else if(type>33.5){
  float wave=grain(vec2(h.z*63.+sin(h.y*12.+clockTime),h.y*5.+clockTime*4.));
  diffuseColor.rgb*=.64+1.22*wave;
}else if(type>9.5){
  diffuseColor.rgb=texture2D(plates,vPlate).rgb;
}else if(type>8.5){
  float rock=grain(p*4.+grain(p*6.));
  float seam=grain(vec2(p.x*1.6,h.y*15.+rock*1.5));
  diffuseColor.rgb*=.27+.52*rock+.41*seam+.38*grit;
}else if(type>7.5){
  float green=grain(p*.44)+.35*grain(p*2.)+.21*grain(p*9.);
  float row=abs(fract(h.y*.646)-.5);
  float horizon=1.-smoothstep(4.,8.4,h.y+green*1.3);
  diffuseColor.rgb=mix(vec3(1.24,1.63,1.81),vec3(.29,.56,.29)*(.5+green),horizon);
  diffuseColor.rgb*=1.-.53*smoothstep(.478,.492,row);
}else if(type>6.5){
  float line=abs(fract((h.z-h.y*.43)*.29)-.4);
  if(line>.008||h.y<3.5||grain(h.yz*.6)<.5)discard;
  diffuseColor.rgb*=1.6;
}else if(type>5.5){
  diffuseColor.rgb*=.45+.4*grain(p*1.6)+.47*grit;
}else if(type>4.5){
  vec2 q=p*vec2(4.,8.);
  float w=grain(q+vec2(clockTime*.55,grain(q*.19+clockTime*.19)*2.8));
  float glint=smoothstep(.72,.96,w);
  diffuseColor.rgb=diffuseColor.rgb*(.61+.48*w+.34*grain(p*1.4))+vec3(.48)*glint;
}else if(type>.5){
  bool wall=type>3.5;
  vec2 coord=wall?vec2(h.x+h.z,h.y):h.xz;
  vec2 tile=coord*(wall?vec2(1.91,4.37):type>2.5?vec2(1.7):type>1.5?vec2(.54,5.36):vec2(3.45,6.9));
  if(type<2.5||wall)tile.x+=.5*mod(floor(tile.y),2.);
  vec2 line=abs(fract(tile)-.5);
  vec2 edge=smoothstep(vec2(.47)-fwidth(tile)*.43,vec2(.5)+fwidth(tile)*.43,line);
  float seam=max(edge.x,edge.y);
  diffuseColor.rgb*=shade*(.79+.32*speck(floor(tile)))*(1.-.58*seam);
  if(type>1.5&&type<2.5)diffuseColor.rgb*=.86+.22*grain(p*vec2(2.,98.));
}else{
  diffuseColor.rgb*=shade;
}
if(type<7.5){
  float sun=grain(p*.74)+grain(p*2.4)*.32;
  vec2 grille=abs(fract((h.xz-h.y*vec2(.38,.22))*vec2(.53,.333))-.5);
  diffuseColor.rgb*=.81+.34*smoothstep(.36,.84,sun);
  diffuseColor.rgb*=1.-.134*smoothstep(.446,.471,max(grille.x,grille.y));
}
`;

export function surface(T, data, displays, tr, time) {
  const { p, v, c, k, n } = data;
  const g = new T.BufferGeometry();
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const brush = canvas.getContext('2d');
  brush.scale(1, 0.5);
  brush.fillStyle = '#123f36';
  brush.fillRect(0, 0, 256, 512);
  displays.forEach(({ name, latin }, i) => {
    const y = i * 80;
    brush.fillStyle = '#eacc88';
    brush.fillRect(5, y + 5, 6, 70);
    brush.font = 'bold 25px sans-serif';
    brush.fillStyle = 'white';
    brush.fillText(tr(name), 22, y + 38, 225);
    brush.font = 'italic 21px serif';
    brush.fillStyle = '#c1d6c0';
    brush.fillText(latin, 22, y + 65, 225);
  });
  const atlas = new T.CanvasTexture(canvas);
  atlas.colorSpace = T.SRGBColorSpace;
  let start = 0;
  for (let i = 0; i < n; i++) {
    const tag = k[i * 4];
    c[4 * i + 3] = tag;
    if (tag >= 10 && tag < 10 + displays.length) {
      // quad = ABC ACD. Store two corner bits in the tag.
      if (!i || tag !== k[4 * i - 4]) start = i;
      c[4 * i + 3] = 10 + 4 * (tag - 10) + [0, 1, 3, 0, 3, 2][(i - start) % 6];
    }
  }
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('normal', new T.BufferAttribute(v, 4, true));
  g.setAttribute('color', new T.BufferAttribute(c, 4, true));
  indexCorners(T, g);
  const coords = Int16Array.from(g.attributes.position.array, (x) => Math.round(x * 512));
  g.setAttribute('position', new T.BufferAttribute(coords, 3));
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  material.customProgramCacheKey = () => 'neungdong-room';
  material.onBeforeCompile = (s) => {
    s.uniforms.clockTime = time;
    s.uniforms.plates = { value: atlas };
    s.vertexShader =
      'varying vec4 vPark; varying vec2 vPlate;\n' +
      s.vertexShader.replace(
        '#include <color_vertex>',
        `
   #include <color_vertex>
   float tag=floor(color.a*255.+.5);
   vPark=vec4(position/512.,tag);
   vColor.a=1.;
   vec2 uvPlate=vec2(mod(tag,2.),step(1.5,mod(tag-10.,4.)));
   vPlate=vec2(mix(.008,.992,uvPlate.x),1.-(floor((tag-10.)/4.)*80.+mix(78.,2.,uvPlate.y))/512.);
   vPark.w=tag;
   `,
      );
    s.fragmentShader =
      grain +
      'uniform float clockTime;uniform sampler2D plates;varying vec2 vPlate;\n' +
      s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + detail);
  };
  const mesh = new T.Mesh(g, material);
  mesh.scale.setScalar(1 / 512);
  mesh.name = 'sight-neungdong-gallery';
  return {
    mesh,
    dispose() {
      atlas.dispose();
      material.dispose();
      g.dispose();
    },
  };
}
