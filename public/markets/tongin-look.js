// The surface of Tongin Market's mesh: what each corner is comes with it (aA: kind, a number of its own, daylight
// under the vault, lamp light). The light was worked out beforehand by scripts/markets/tongin/mesh.py.
const KIND = ['PLAIN', 'PIC', 'LIT', 'BOARD', 'LOUVRE', 'SLATS', 'MILK', 'ASPHALT', 'GLOW', 'GLASS', 'ROOM', 'BRICK', 'SHUTTER', 'CONCRETE', 'WOOD', 'LETTERS', 'STEEL', 'CLOTH', 'STONE'];
const HEAD = KIND.map((k, i) => `#define T_${k} ${i}`).join('\n') + '\n';
const NOISE = `float tH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float tN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(tH(i),tH(i+vec2(1,0)),f.x),mix(tH(i+vec2(0,1)),tH(i+1.),f.x),f.y);}
float tFade(float w){return 1.-smoothstep(.35,1.1,w);}
`;
// a room behind an opening, seen from the street: where the look through the opening meets a box of W x 2.7 x 2.3 m. The far wall is a picture
const ROOM = `vec3 tRoom(vec2 q,float W,float k,float lit,vec3 wn){vec3 d=normalize(vW-cameraPosition),t=normalize(cross(vec3(0.,1.,0.),wn));float into=max(-dot(d,wn),.02),a=dot(d,t),D=2.3;
  float zx=a>0.?(W-q.x)/max(a,1e-4)*into:q.x/max(-a,1e-4)*into,zy=d.y>0.?(2.68-q.y)/max(d.y,1e-4)*into:(q.y+.02)/max(-d.y,1e-4)*into,z=min(D,min(zx,zy));vec2 p=q+vec2(a,d.y)/into*z;vec3 c;float w=z/D;
  vec4 r=uRooms[int(k+.5)];vec2 e=vec2(p.x/W,clamp(p.y/2.68,0.,1.));
  if(z>=D-1e-3)c=textureGrad(uMap,r.xy+vec2(fract(e.x*max(1.,floor(W/3.4+.5))),1.-e.y)*r.zw,dFdx(q)*r.zw/3.,dFdy(q)*r.zw/3.).rgb;
  else if(zy<zx&&zy<D){if(d.y>0.){float l=smoothstep(.09,.05,abs(w-.45))*step(.2,fract(p.x/2.))*step(fract(p.x/2.),.8);c=mix(vec3(.62,.60,.54),vec3(2.6,2.5,2.2),l);}else c=vec3(.20,.17,.15)*(.7+.5*tN(p*vec2(3.,1.)+w*9.));}
  else{vec2 s=vec2(w*.6+.2,1.-e.y);c=mix(vec3(.42,.38,.32),textureLod(uMap,r.xy+s*r.zw,1.).rgb,.72)*.8;}
  c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.98)*vec3(1.22,.97,.64);c*=.45+c*1.1;float glow=.35+.65*exp(-pow((z-1.05)*.9,2.));return c*lit*glow*mix(.62,1.,smoothstep(0.,.8,p.y));}
`;
export function material(THREE, U, d) {
  const m = new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, envMapIntensity: .55, transparent: true, forceSinglePass: true }), [W, H] = d.sheet, rooms = Float32Array.from(d.rooms.flatMap(([x, y, w, h]) => [(x + 1) / W, (y + 1) / H, (w - 2) / W, (h - 2) / H]));
  m.name = 'market-tongin'; m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -6; // over the paving of the street (src/street-surfaces.js)
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uMap: U.map, uNight: U.night, uOpen: U.open, uRooms: { value: rooms } });
    s.vertexShader = 'attribute vec4 aA;attribute vec3 aC;\nvarying vec4 vC;varying vec2 vQ;varying vec3 vW;varying vec3 vWn;varying float vS;varying float vH;flat varying ivec2 vK;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      {vK=ivec2(aA.xy+.5);vC=vec4(aC,aA.w/255.);vS=aA.z/255.;vH=mix(1.,3.4,step(.5,-normal.y));vWn=normal;vW=(modelMatrix*vec4(transformed,1.)).xyz;bool pic=vK.x==1||vK.x==2||vK.x==3||vK.x==15||(vK.x==17&&vK.y==255);vQ=pic?uv:uv*32.-16.;}`);
    s.fragmentShader = HEAD + 'uniform sampler2D uMap;uniform float uNight;uniform float uOpen;uniform vec4 uRooms[8];varying vec4 vC;varying vec2 vQ;varying vec3 vW;varying vec3 vWn;varying float vS;varying float vH;flat varying ivec2 vK;\nfloat tSky;vec3 tGlow;\n' + NOISE + ROOM + s.fragmentShader
      .replace('#include <map_fragment>', `
      int K=vK.x;float par=float(vK.y)/255.;vec3 col=vC.rgb*vC.rgb*(.3*vC.rgb+.7),wn=normalize(vWn);vec2 q=vQ,fw=fwidth(q);tSky=vS;tGlow=vec3(0.);float rough=.8,metal=0.,alpha=1.;vec3 bump=vec3(0.);
      float dirt=tN(vW.xz*1.7+vW.y*2.3)*.6+tN(vW.xy*6.+vW.z*5.)*.4;
      if(K==T_PIC||K==T_LIT||K==T_BOARD||K==T_LETTERS||(K==T_CLOTH&&vK.y==255)){vec3 tx=texture2D(uMap,q).rgb;
        if(K==T_LETTERS){alpha=smoothstep(.5-max(fwidth(tx.r),.08),.5+max(fwidth(tx.r),.08),tx.r);if(alpha<.02)discard;col=vec3(.86,.88,.86);tGlow=vec3(.9,.95,1.)*uNight*1.5;rough=.5;}
        else{col=tx;
          if(K==T_LIT)tGlow=tx*(.10+uNight*1.35*par*mix(.12,1.,uOpen));
          if(K==T_BOARD)tGlow=tx*(.16+uNight*.10)*uOpen;
          if(K==T_BOARD&&par>.5){float y=vW.y*16.,f=fwidth(y),r=fract(y)-.5;bump.y=-sign(r)*smoothstep(.0,.5,abs(r))*.9*tFade(f*1.4);col*=1.-.16*smoothstep(.36,.5,abs(r))*tFade(f*1.4);rough=.42;}
          if(K==T_CLOTH){tGlow=tx*tx*(vS*.30*(1.-uNight));rough=.95;}}}
      else if(K==T_MILK){float x=min(q.x,0.);vec2 g=vec2(abs(fract(vW.x*.5)-.5),0.);col=vec3(.78,.82,.84)*(.93+.07*dirt);float day=1.-uNight;if(wn.y<-.05&&par>.5){float o=abs(q.y),l=min(min(abs(o-1.),abs(o-1.7)),min(abs(o-2.3),abs(o-.42)))-.022,s=min(abs(fract(vW.x*.88)-.5)*1.13,9.)-.014;vec2 w=vec2(fw.y,fwidth(vW.x))+.004;float k=max(1.-smoothstep(0.,w.x,l),(1.-smoothstep(0.,w.y,s))*step(.42,o));col=mix(col*mix(vec3(.80,.90,1.),vec3(1.),step(o,.42)),vec3(.07,.05,.04),k*.92);}
        if(wn.y>.05){col=vec3(.36,.42,.42)*(.8+.3*dirt);day=0.;}tGlow=col*(par*1.75*day*uDay()+uNight*.05);tSky=.8;rough=.35;}
      else if(K==T_LOUVRE){float y=q.y*17.,f=fract(y),k=tFade(fwidth(y));col*=mix(.75,.35+.95*smoothstep(.0,.8,f),k);bump.y=.5*k;rough=.6;}
      else if(K==T_SLATS){float y=q.y*11.,f=abs(fract(y)-.5),k=tFade(fwidth(y));float id=tH(vec2(floor(y),floor(q.x*.7+tH(vec2(floor(y),3.))*3.)));col*=(.78+.4*id)*(.9+.2*tN(vec2(q.x*3.,y*4.)))*mix(1.,1.-.8*smoothstep(.40,.48,f),k);rough=.6;}
      else if(K==T_ASPHALT){float a=tN(vW.xz*46.)*.5+tN(vW.xz*19.)*.5,b=tN(vW.xz*.6),e=tN(vW.xz*2.4+7.);col*=mix(1.,.72+.56*a,tFade(fw.x*30.))*(.80+.34*b)*(.92+.16*e);float cr=abs(tN(vW.xz*.85+tN(vW.xz*2.)*.6)-.5);col*=1.-.22*(1.-smoothstep(.0,.008,cr))*tFade(fw.x*18.);
        float w=1.-smoothstep(.045,.055+fw.y,abs(abs(q.y)-1.62+tN(vec2(vW.x*.4,1.))*.05));col=mix(col,vec3(.52,.36,.06)*(.7+.4*a),w*(.35+.5*smoothstep(.35,.7,tN(vW.xz*3.+2.))));rough=mix(.92,.55,smoothstep(.62,.8,tN(vW.xz*.45+4.))*.7);}
      else if(K==T_GLOW){tGlow=vC.rgb*vC.rgb*par*mix(1.5,3.4,uNight)*mix(.0,1.,max(uOpen,step(.99,par)*.35));if(vK.y==1){float y=fract((vW.y*2.2+atan(vWn.x,vWn.z)/6.2832));col=y<.33?vec3(.6,.03,.04):y<.66?vec3(.85):vec3(.05,.10,.45);tGlow=col*uNight*.8;}}
      else if(K==T_GLASS){float r=pow(1.-abs(dot(normalize(cameraPosition-vW),wn)),3.);alpha=.04+.40*r;col=vec3(.10,.13,.13);rough=.06;}
      else if(K==T_ROOM){float lit=uOpen*(vC.b*.55+.25*uNight);tGlow=tRoom(q-vec2(0.,0.),vC.r*12.,floor(vC.g*8.),lit,wn)*(1.7+par*1.7);col=vec3(.02);tSky=.2;rough=1.;}
      else if(K==T_BRICK){vec2 b=q*vec2(4.6,14.);b.x+=.5*mod(floor(b.y),2.);vec2 f=abs(fract(b)-.5);float k=tFade(max(fw.x*4.6,fw.y*14.)),j=max(smoothstep(.45,.48,f.x),smoothstep(.38,.44,f.y));col=mix(col*(.72+.5*tH(floor(b))),vec3(.34,.31,.27),j*k);rough=.9;}
      else if(K==T_SHUTTER){float y=q.y*12.,f=fract(y)-.5,k=tFade(fwidth(y));bump.y=f*1.6*k;col*=1.-.35*smoothstep(.34,.5,abs(f))*k;rough=.45;metal=.3;}
      else if(K==T_CONCRETE){vec2 b=q*vec2(1.6,1.6);float k=tFade(fw.x*12.),h=1.-smoothstep(.03,.045,length(fract(b)-.5));vec2 s=abs(fract(q*vec2(.55,1.1))-.5);col*=(.84+.2*tN(q*3.)+.1*tN(q*17.)*k)*(par>.6?(1.-.6*h*k)*(1.-.28*max(smoothstep(.488,.497,s.x),smoothstep(.48,.495,s.y))):1.);rough=.9;}
      else if(K==T_WOOD){float y=q.y*9.,f=abs(fract(y)-.5),k=tFade(fwidth(y));col*=(.74+.45*tH(vec2(floor(y),floor(vW.x*.6))))*(.86+.28*tN(vec2(q.x*4.,y*5.)))*(1.-.65*smoothstep(.44,.5,f)*k);rough=.75;}
      else if(K==T_STEEL){col*=.93+.10*tN(vec2(vW.x*2.+vW.z*2.,vW.y*90.))*tFade(fwidth(vW.y)*60.)+.10*dirt;rough=.42;metal=.35;}
      else if(K==T_CLOTH){float w=tN(q*vec2(3.,2.2))+.5*tN(q*vec2(9.,5.));col*=.74+.34*w;bump=vec3(tN(q*4.)-.5,0.,tN(q*4.+9.)-.5)*.7;rough=.9;}
      else if(K==T_STONE){col*=.85+.25*tN(vW.xz*22.+vW.y*22.);}
      if(K!=T_MILK&&K!=T_GLOW&&K!=T_GLASS&&K!=T_ROOM){col*=.90+.16*dirt;if(K!=T_ASPHALT)col*=mix(.68,1.,1.);}
      float lamp=vC.a*vC.a*1.6;tGlow+=col*vec3(1.,.64,.29)*lamp*uOpen*mix(7.5,6.,uNight);if(K!=T_MILK)tGlow+=col*vec3(1.,.80,.58)*uOpen*uNight*(.18+.18*smoothstep(4.6,1.,vH));
      diffuseColor=vec4(col,alpha);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(dot(bump,bump)>0.){vec3 t=normalize(inverseTransformDirection(normal,viewMatrix)+bump*.45);normal=normalize((viewMatrix*vec4(t,0.)).xyz);}')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=tGlow;')
      .replace('#include <aomap_fragment>', `float ao=mix(tSky,1.,.10);{vec3 i=reflectedLight.indirectDiffuse;i=mix(i,col*dot(i/max(col,vec3(.02)),vec3(.3,.45,.25))*vec3(1.06,1.,.92),.8);reflectedLight.indirectDiffuse=i*ao*2.1;}reflectedLight.indirectSpecular*=min(1.,ao*1.1);reflectedLight.directDiffuse*=smoothstep(.45,1.,tSky);reflectedLight.directSpecular*=smoothstep(.45,1.,tSky);`)
      .replaceAll('uDay()', '1.');
  };
  m.customProgramCacheKey = () => 'market-tongin-3'; return m;
}
