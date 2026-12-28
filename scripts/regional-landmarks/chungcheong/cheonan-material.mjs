// Small, generated surface atlas. The same UVs key reflected daylight,
// roughness and baked light. The model never needs a light or a sign texture.
import {PNG} from 'pngjs';
import {hexToLinear} from '../../lib/leveled-kit.mjs';
import {grade,beds} from './cheonan-plan.mjs';

// Surface, night light, roughness, metal fraction. Keep all colours here
// in sRGB. Use unique temporary vertex keys until the final weld.
const palette={
  block:[0xc9c0af], flutes:[0xe3d9c4], travertine:[0xd8cdbc],
  westStone:[0xd6c6ae], end:[0xc5bead], back:[0xbcb8ad],
  cap:[0xdad4c6,[29,29,27],146,40], shade:[0xa49e8b],
  ribside:[0xb7a995], basalt:[0x504d4b], rail:[0x352f2b,[8,7,6],148,88],
  alu:[0xa3b4bb,[33,38,42],96,108], sill:[0xc1c0b9,[33,32,31],97,98],
  steel:[0xe7d9bd,[115,92,58],83,92], frost:[0xe2dfcf,[138,129,100],115,20],
  bronze:[0x776355,[27,23,19],143,88], brass:[0xb89865,[45,36,20],92,116],
  gasket:[0x292625], jamb:[0x62584b,[24,18,15],118,97],
  vent:[0x706b61,[12,11,9],156,75],charcoal:[0x494847], rubber:[0xe9ae25,[52,35,6]],
  corner:[0xa4bac5,null,68,86],return:[0x89a2b0,null,68,85],
  westGlass:[0x76969e,null,67,91],glassRoof:[0x537983,[24,29,31],85,93],
  shaded:[0x50575a,null,75,62], retail:[0x6c7779,null,71,65],
  coachGlass:[0x71838b,null,75,82],door:[0x788788,null,49,68],
  transom:[0x716e62,[153,130,91],75,61],
  warm:[0xffefcf,[255,215,151],87,14],fluor:[0xfdfaf1,[225,228,212],89,16],
  ceiling:[0xa79782,[103,86,67]],soffit:[0xbcb7a8,null,170],
  metalwork:[0x72695f,[28,26,23],116,85],board:[0x222323],
  tactile:[0xb48945,[41,35,26]],concrete:[0x858176],
  granite:[0xb2aea5],curb:[0x8a8981],inset:[0x77756d],line:[0xd8d4c6],
  mat:[0x3e4140],soil:[0x413a33],wood:[0x554437],timber:[0x83624a],
  leaf:[0x506a3c],fresh:[0x63804b],newLeaf:[0x8e9d58],shadowLeaf:[0x395232],
  bush:[0x566c37],sprig:[0x75833d],
};
for(let i=2;i<=22;i++)palette['bay'+i]=[0xffffff];
const names=Object.keys(palette);
export const paint=Object.fromEntries(names.map((s,i)=>[s,0xfb007d+(86+2*i)*256]));
const code=a=>a.map(x=>Math.round(x*255)).join();
const keys=new Map(names.map(k=>[code(hexToLinear(paint[k])),k]));
if(keys.size!==names.length)throw Error('Check the material IDs on the welded mesh');
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)*clamp(x)*(3-2*clamp(x));
const rad=(x,y)=>Math.exp(-x*x-y*y);
const fraction=x=>x-Math.floor(x);
const scale=(a,f)=>a.map(c=>Math.round(Math.max(0,Math.min(255,c*f))));
const W=512,H=256, size=128;
const pixels=(p,x,y,rgb)=>p.data.set([...rgb,255],(x+y*p.width)*4);
const segment=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
function numeral(n,u,v) {
  // The little ochre numerals in the photograph are read along the aisle.
  const s=String(n),col=(u-.5)*2.25+s.length/2,i=Math.floor(col);
  if(i<0||i>=s.length)return false;
  const x=fraction(col),y=1-v;
  const h=cy=>x>.21&&x<.79&&Math.abs(y-cy)<.045;
  const e=(cx,cy)=>Math.abs(x-cx)<.085&&Math.abs(y-cy)<.177;
  return [...segment[Number(s[i])]].some(k=>({
    a:h(.112), b:e(.79,.316),c:e(.79,.68),d:h(.887),e:e(.21,.68),f:e(.21,.316),g:h(.5),
  })[k]);
}
function maps() {
  const base=new PNG({width:W,height:H}),night=new PNG({width:W,height:H});
  const surface=new PNG({width:W,height:H});
  for(let i=0;i<8;i++)for(let v=0;v<size;v++)for(let u=0;u<size;u++) {
    const x=(i%4)*size+u,y=(i>>2)*size+v;
    const U=clamp((u-2)/123),V=clamp((v-2)/123);
    let c=[255,255,255],e=[0,0,0],r=185,m=3;
    if(!i) {
      const k=names[Math.min(names.length-1,Math.max(0,u-2))];
      const [,light,rough,metal]=palette[k];
      r=rough??r;m=metal??m;e=light||e;
    } else if(i===1) {
      // Large panels, limestone blocks in running courses and soft light
      // trapped under the cornice. Do not project windows on these walls.
      const a=U*17,b=V*9;
      const d=Math.floor(a)*7+Math.floor(b)*11;
      let f=.952+.029*Math.cos(d*1.8)+.018*Math.cos(d*.55);
      if(fraction(a)<.12||fraction(b)<.083)f-=.112;
      c=scale(c,f*(.84+.16*smooth(V*6)));
      e=scale([77,57,35],.19+.81*rad((fraction(U*6)-.5)/.35,V*4));
    } else if(i===2) {
      // Silver-blue corner. Darker band at each slab and glimpses of the
      // warm interiors through a second layer of screen glass.
      const b=fraction(4*V),a=fraction(14*U);
      const floor=b<.145,frame=a<.063||b>.958;
      const tone=.82+.09*Math.sin(U*7-.6)+.075*Math.cos(.52*Math.floor(14*U));
      c=scale(c,(floor?.62:frame?.76:tone)*(.86+.14*smooth(V*2)));
      e=scale([135,132,108],floor||frame?.086:.19+.67*rad((b-.73)*2.96,0)*(.61+.31*Math.cos(5*Math.floor(U*7)+Math.floor(V*4))));
      r=frame?117:63;m=frame?122:86;
    } else if(i===3) {
      // Lobby. A dark jamb, a lit ceiling and an uneven depth behind it.
      const a=U*24,b=fraction(a),door=Math.floor(a);
      const light=.62+.27*Math.cos(door*1.382);
      const glow=.55*rad((b-.42)*2,(V-.78)*3.7)+.42*rad(0,(V-.88)*9);
      const interior=(b<.087||b>.91)?.39:1;
      e=scale([238,189,122],interior*(.28+.72*light)*(.41+.71*glow));
      c=scale(c,(.68+.26*V+.075*Math.cos(door*1.38))*(.83+.17*interior));
      if(b>.12&&b<.81&&V<.9) {
        const shelf=(V>.40&&V<.42)||(V>.62&&V<.641);
        const light=rad((b-.65)*2.3,(V-.85)*4.21);
        if(shelf){ c=scale(c,.78);e=scale(e,.52); }
        if(V<.19+.09*Math.cos(door*1.55))e=scale(e,.51);
        c=[Math.min(255,c[0]+22*light),Math.min(255,c[1]+14*light),c[2]];
      }
      r=64;m=60;
    } else if(i===4) {
      const k=Math.min(4,Math.floor(u/26)),j=Math.min(4,Math.floor(v/26));
      const number=2+k+5*j;
      const ink=numeral(number,clamp((u-26*k-2)/21),clamp((v-26*j-2)/21));
      c=ink?[240,176,57]:[31,32,35];e=ink?[220,149,56]:[5,6,7];
    } else if(i===5) {
      // Basalt paving and a shallow pool of reflected light at the doors.
      const b=Math.floor(U*26),a=Math.floor(V*13);
      const joints=(fraction(26*U)<.084||fraction(13*V)<.056);
      const u0=99*U-2,v0=23.04+26.48*V;
      let occlusion=0;
      for(const [left,right,front,back] of beds) {
        const dist=Math.hypot(Math.max(0,left-u0,u0-right),Math.max(0,front-v0,v0-back));
        occlusion=Math.max(occlusion,.32*Math.exp(-.94*dist));
      }
      const f=(joints?.825:.938)+.035*Math.sin(19*a+47*b)-occlusion;
      c=scale(c,f*(.68+.32*smooth(V*7)));
      e=scale([98,72,45],.092+.85*rad((U-.485)*10,V*5)+.28*rad((fraction(U*6)-.5)*2,V*9));
      r=189;m=7;
    } else if(i===6) {
      // Non-emissive bands wrap the post. UV height is relative to the
      // tilted platform at the foot of that particular post.
      const q=fraction(V*5.34+.1);
      if(q<.145)c=[44,48,49];
      c=scale(c,.80+.17*smooth(V*6));
      r=218;m=2;
    } else {
      const f=fraction(U*18),g=fraction(V*6);
      const strength=.32+.53*rad((f-.5)*1.9,(fraction(V*2)-.52)*2.9);
      e=scale([95,92,85],strength);
      c=scale(c,(f<.08||g<.063?.73:.94)*(.72+.27*strength));
      r=186;
    }
    pixels(base,x,y,c);pixels(night,x,y,e);pixels(surface,x,y,[255,r,m]);
  }
  return {base,night,surface};
}

function chart(k,u,y,v) {
  switch(k) {
    case 'back':return [1,(u+5)/104,(y-10.9)/13.6];
    case 'westStone':return [1,(u+115.5)/54.5,(y-5.28)/28.65];
    case 'end':return [1,(v+10.6)/33.8,(y-5.36)/14.19];
    case 'travertine':return [1,v>40?(u+58.4)/32.4:(u+5)/113,(y-5.31)/14.24];
    case 'flutes':return [1,(u-8)/47,(y-5.31)/16];
    case 'corner':return [2,(u+23)/19,(y-5.39)/12.23];
    case 'return':return [2,(v-31.73)/18.18,(y-5.39)/12.23];
    case 'westGlass':return [2,(u+99)/24,(y-7.68)/24.72];
    case 'shaded':case 'retail':return [3,(u+115.5)/224,(y-.32)/3.88];
    case 'coachGlass':return [3,(u+38)/125,(y-grade(u,v)+.34)/3.63];
    case 'door':return [3,u<0?(u+25.89)/33.36:.25+(u-40.6)/32.4,(y-.32)/2.99];
    case 'granite':return [5,(u+2)/99,(v-23.04)/26.48];
    case 'rubber':return [6,.5,(y-grade(Math.round(u/7)*7,-30)+.165)/2.525];
    case 'soffit':case 'concrete':return [7,(u+38)/125,(v+31.56)/8.61];
    default:return null;
  }
}
export function finish(doc) {
  const root=doc.getRoot(), [node]=root.listNodes(), [p]=node.getMesh().listPrimitives();
  const pos=p.getAttribute('POSITION'),rgb=p.getAttribute('COLOR_0'),scale=node.getScale()[0];
  const uv=new Uint16Array(pos.getCount()*2);
  for(let j=0;j<pos.getCount();j++) {
    const k=keys.get(code(rgb.getElement(j,[]))),a=pos.getElement(j,[]).map(h=>h*scale);
    let x=1,y=64;
    if(k) {
      rgb.setElement(j,hexToLinear(palette[k][0]));
      const t=chart(k,...a);
      if(t) {
        const [i,U,V]=t;
        x=(i%4)*size+2+123*clamp(U);y=(i>>2)*size+2+123*clamp(V);
      } else if(k.startsWith('bay')) {
        const n=Number(k.slice(3))-2;
        const side=Math.sign(a[0]-(-1.85+4.03*n));
        x=(n%5)*26+2+21*clamp(.5-side*(a[2]+28.91)/.78);
        y=size+Math.floor(n/5)*26+2+21*clamp((a[1]-3.82)/.73);
      } else x=2+names.indexOf(k);
    }
    uv[2*j]=Math.round(65535*(x+.5)/W);uv[2*j+1]=Math.round(65535*(y+.5)/H);
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setNormalized(true).setArray(uv).setBuffer(root.listBuffers()[0]));
  const {base,night,surface}=maps(), texture=(name,map)=>doc.createTexture(name)
    .setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(map)));
  const mat=p.getMaterial().setExtras({receiveShadow:true}).setMetallicFactor(1).setRoughnessFactor(1)
    .setBaseColorTexture(texture('Cheonan stone, bands and bays',base))
    .setMetallicRoughnessTexture(texture('Cheonan finishes',surface))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(texture('Cheonan spill and windows',night));
  for(const t of [mat.getBaseColorTextureInfo(),mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()])
    t.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
