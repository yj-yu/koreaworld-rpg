// Anonymous walkers only. Photo-guided colour combinations and visual
// variety, not a census, an occupation, or a transferable player outfit.
// This module is fetched on the first KP crowd frame, never at KR boot.
import { packLin } from '../avatar/look.js';

const skin = ['#eabb99','#f0c8aa','#d8a181','#e0ae8c','#eac0a1'].map(packLin);
const hair = ['#221e1d','#312521','#1c1d22','#392a25','#262425'].map(packLin);
const grey = ['#434244','#827e79','#3d3837','#adaba6','#615c59'].map(packLin);
const trousers = ['#252935','#30383e','#272831','#383c4a','#353336','#373f49','#242935'].map(packLin);
const slacks = ['#46494b','#423b35','#353c3f','#46473f','#32313a','#3f4c57'].map(packLin);
const ink = [0x2e3544,0x323b48,0x424749,0x272a32,0x384454,0x55585d,0x242c39,0x3f424c];
const work = [0x52605d,0x635c4b,0x525b65,0x4d5149,0x535f72,0x655850,0x454747,0x6e6852];
const shirt = [0xf4f2eb,0xe6eef1,0xd3dfe6,0xe6e8e8,0xc9d4e7,0xdde4de,0xedeade];
const blouse = [0xe7eaed,0xacc8cb,0x7c98a7,0xf1ece3,0xd4bccb,0x9496af,0xcbe1e8,0x96b5b2];
const jacket = [0x655663,0x495c70,0x882f46,0x424458,0x39495b,0x557376,0x713f50,0x626d76];
const coat = [0x343947,0x252934,0x47505a,0x34576a,0x40353d,0x532d3b,0x3d4146,0x2e2f35];
const uniform = [0x222e49,0x273a5a,0x252e41,0x243653], navy = packLin('#23334c');
const mix = n => {
  n = Math.imul(n ^ n >>> 16, 0x7feb352d);
  n = Math.imul(n ^ n >>> 15, 0x846ca68b);
  return (n ^ n >>> 16) >>> 0;
};

function set(capital, season) {
  const summer = season === 2, winter = season === 0;
  function pick(ids, usable, seed, older, adult, hour) {
    const r = mix(seed), p = r % 100;
    const child = !adult && !older && p < 8 && hour >= 7 && hour < 18;
    const kind = older ? 'senior' : child ? 'child' :
      p < (capital ? 16 : 37) ? 'worker' : p < (capital ? 64 : 58) ? 'office' : 'youth';
    const target = 'kr-' + kind + (kind === 'worker' ? '' :
      kind === 'child' ? (r & 1024 ? '-boy' : '-girl') : (r & 1024 ? '-m' : '-f'));
    const i = ids.indexOf(target);
    return usable.includes(i) ? i : usable[(r >>> 8) % usable.length];
  }
  function look(id, seed) {
    const a = mix(seed), b = mix(a), d = mix(b), chance = b % 100;
    const child = id.startsWith('kr-child'), older = id.startsWith('kr-senior');
    const office = id.startsWith('kr-office'), field = id === 'kr-worker';
    const female = id.endsWith('-f'), city = capital && !field;
    let tops = city ? ink : work;
    if (child) tops = winter || !summer && chance < 44 ? uniform : shirt;
    else if (winter) tops = female && chance < 31 ? jacket : city ? coat : work;
    else if (female) tops = summer || !office && chance < (city ? 55 : 34) ? blouse : jacket;
    else if (summer && !office || !field && !office && chance < (city ? 32 : 14)) tops = shirt;
    const pants = city ? trousers : slacks;
    const bottom = child ? navy : pants[d % pants.length];
    // Existing meshes have a case, tote, walking stick or back pack.
    // The signs on skin and trousers are the shared shader's visibility flags.
    const carries = id === 'kr-senior-m' ? 9 : child ? 79 : female ? 68 : office ? 53 : 31;
    const head = older ? grey : hair;
    const glasses = (d >>> 9) % 100 < (older ? 42 : child ? 10 : 23);
    return {
      hs: .94 + (a >>> 12) % 13 * .01, wf: .95 + (b >>> 8) % 12 * .01,
      c: tops[(b >>> 18) % tops.length],
      lk: [skin[(a >>> 6) % skin.length] * ((d >>> 17) % 100 < carries ? 1 : -1),
        head[(a >>> 22) % head.length], bottom * (glasses ? -1 : 1)]
    };
  }
  return { pick, look };
}
const sets = [false, true].map(city => [0, 1, 2].map(season => set(city, season)));
// Use the same seasonal cutoffs as sleeveShare(), including its month
// fallback when weather has not arrived at this destination yet.
export function wardrobe(capital, sleeve) {
  return sets[capital ? 1 : 0][sleeve >= 1 ? 0 : sleeve <= .5 ? 2 : 1];
}

// Mark only the extra garment panels. 10 keeps the artist's colour, 11
// shades the walker's fabric. The shared padded sleeve offset also moves
// these trims, so the collar and pockets sit above a winter jacket.
export function fabric(sh) {
  // Keep the basic shader usable if the optional animation texture
  // misses a load. Dark stockings follow the same cutoff as padded coats.
  const stocking = sh.uniforms?.uSlv ? '(uSlv>=1.?_lk(aLk.z)*.72:_lk(aLk.x)*.53)' : '_lk(aLk.x)*.53';
  sh.vertexShader = sh.vertexShader
    .replace('vColor.rgb=bc;', `vColor.rgb=_k==10||_k==12?color.rgb:_k==11?instanceColor.rgb*color.rgb:_k==13?_lk(aLk.z)*color.rgb:_k==14?${stocking}:bc;`)
    .replace('if(_k==3||_slv)', 'if(_k==3||_slv||_k==10||_k==11)');
}

// Measurements in millimetres on the nine existing CC0 bind meshes. Each
// pair of centres follows the tilt of a shirt from the neck to the waist.
// The fit uses the actual triangles and their bone weights, not a billboard.
const fitting = {
  'kr-office-m': [-17,1408, -24,1001, 1],
  'kr-office-f': [-5,1313, -6,1000, .91],
  'kr-youth-m': [-24,1387, -22,976, 1],
  'kr-youth-f': [-2,1295, -5,984, .9],
  'kr-worker': [-27,1379, -31,970, 1],
  'kr-senior-m': [-27,1314, -31,937, .94],
  'kr-senior-f': [5,1235, 2,931, .89],
  'kr-child-boy': [-19,937, -20,674, .68],
  'kr-child-girl': [-24,909, -21,707, .65]
};

function drape(g, indices) {
  const {position:P,uv} = g.attributes;
  const front = [];
  for(let i=0;i<indices.length;i+=3) {
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    if ([a,b,c].some(v => {
      const code = uv.getX(v), bone = code >> 8;
      return code === 771 || bone === 5 || bone > 6 && bone !== 10;
    })) continue;
    const x=P.getX(a),y=P.getY(a),dx=P.getX(b)-x,dy=P.getY(b)-y,ex=P.getX(c)-x,ey=P.getY(c)-y;
    const det=dx*ey-dy*ex;
    if(det>1e-7)front.push({a,b,c,x,y,dx,dy,ex,ey,det});
  }
  return (x,y,lift) => {
    let z=-Infinity, face;
    for (const f of front) {
      const u=((x-f.x)*f.ey-(y-f.y)*f.ex)/f.det, v=((y-f.y)*f.dx-(x-f.x)*f.dy)/f.det;
      if(u<-.0001 || v<-.0001 || u+v>1.0001)continue;
      const w=1-u-v;
      const d=w*P.getZ(f.a)+u*P.getZ(f.b)+v*P.getZ(f.c);
      if(d>z){z=d;face=[f.a,f.b,f.c,w,u,v];}
    }
    if(!face)return null;
    const weights=new Map();
    for(let j=0;j<3;j++){
      const i=face[j], b=uv.getX(i), w=uv.getY(i);
      for (const [k,f] of [[b>>8,w],[b&255,1-w]]) weights.set(k,(weights.get(k)||0)+face[3+j]*f);
    }
    const [[a,u],[b,v]=[a,0]]=[...weights].sort((a,b)=>b[1]-a[1]);
    return [x,y,z+lift,(a<<8)|b,Math.min(1,u/(u+v))];
  };
}

function sew(id, g, faces, vertex) {
  const [top,neck,low,hem,scale]=fitting[id], follow=drape(g,faces);
  const fit=([x,d,rise=0])=>{
    const y=neck-d*scale, centre=top+(low-top)*(neck-y)/(neck-hem);
    return follow((centre+x*scale)*.001,y*.001,(rise+6)*.001);
  };
  const ivory=0xece9dc, red=0xb02532, seam=.48, shaded=.76, light=1.32;
  function cloth(color,...pts) {
    const p=pts.map(fit);
    if(p.includes(null))return;
    for(let n=2;n<p.length;n++){
      const a=p[0],b=p[n-1],c=p[n];
      const order=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      if(Math.abs(order)<1e-9)continue;
      for(const v of order>0?[a,b,c]:[a,c,b])vertex(v,color);
    }
  }
  function band(x,y,w,h,col,lift=0) {
    cloth(col,[x-w/2,y,lift],[x+w/2,y,lift],[x+w/2,y+h,lift],[x-w/2,y+h,lift]);
  }
  function button(x,y,r=6) {
    cloth(0xa49b85,[x-r,y,11],[x,y-r,13],[x+r,y,11],[x,y+r,10]);
  }
  const school=id.includes('child'), suit=id.includes('office'), workwear=id==='kr-worker'||id==='kr-senior-m'||id==='kr-youth-m';
  // Jacket opening, overlap, sewn pockets and pointed flaps.
  if (workwear) {
    const tail=(neck-hem)/scale;
    // Below the chest the two front panels break at the belt.
    const limit=Math.min(245,tail-30);
    for(let d=24;d<limit;d+=46)band(0,d,5,47,seam,3);
    for(let d=45;d<limit;d+=72)button(0,d);
    for(const side of [-1,1]) {
      if(id==='kr-youth-m' && side<0)continue;
      const x=side*77;
      band(x,105,83,48,shaded,3);
      band(x,153,83,43,shaded,3);
      band(x,107,75,44,light,6);
      band(x,151,75,41,light,6);
      band(x,101,87,26,seam,10);
      cloth(shaded,[x-43,99,12],[x+43,99,12],[x+43,117,14],[x,131,17],[x-43,117,14]);
      button(x,127,5);
    }
  } else if (!school) {
    for(let d=suit?172:132;d<290;d+=53)button(0,d);
    for(const s of [-1,1])band(80*s,250,58,7,seam,4);
  }
  // Open blouse, lapels or the folded neckerchief of a school group.
  if(!workwear && !school){
    cloth(ivory,[-49,0,14],[49,0,14],[0,53,19]);
    cloth(ivory,[-37,38,14],[37,38,14],[0,suit?138:86,20]);
  }
  for(const s of [-1,1]) {
    cloth(workwear?light:ivory,[s*42,-15,4],[s*87,10,7],[s*67,66,22],[s*7,23,18]);
    cloth(workwear?shaded:0xc5c8cb,[s*7,23,18],[s*67,66,22],[s*58,74,11]);
    if(suit)cloth(shaded,[s*75,38,10],[s*102,50,8],[s*11,149,10],[s*31,65,17]);
    if(school) {
      cloth(red,[s*52,-10,14],[s*68,10,19],[0,91,26],[0,63,23]);
      cloth(s>0?red:0x932234,[0,75,24],[s*23,159,17],[s*52,134,15]);
    }
  }
  if (id==='kr-office-m') {
    cloth(0x63363e,[-19,27,25],[19,27,25],[9,54,28],[-9,54,28]);
    cloth(0x662c39,[-8,52,27],[8,52,27],[16,112,30],[0,145,26],[-16,112,30]);
  } else if(id==='kr-office-f') {
    cloth(0x8b3349,[0,50,27],[-50,84,25],[-49,38,25]);
    cloth(0xb34c58,[0,50,27],[50,84,25],[49,38,25]);
    band(0,44,20,19,0x722538,32);
  } else if(id==='kr-senior-f') {
    cloth(0x573447,[-45,7,19],[58,23,21],[0,94,28]);
    cloth(0x89435b,[-53,27,25],[15,59,25],[-11,108,23]);
  }
  if(!school && id!=='kr-youth-m') {
    // Unlettered enamel accent. No insignia, portrait or copied texture.
    band(85,76,31,19,0xb69153,9);
    band(85,78,27,14,0xba342f,11);
  }
}

// A low, slightly peaked cloth cap, sewn in the head's local frame.
function flatCap(vertex) {
  const n=12, centre=-.027;
  const p=(i,r,h,s=0)=> {
    const a=i*Math.PI*2/n;
    return [centre+Math.sin(a)*r*.124,h-Math.cos(a)*.012*r,-.026+s+Math.cos(a)*r*.144,1285,1];
  };
  const tri=(a,b,c,col)=>{for(const q of [a,b,c])vertex(q,col,12);};
  const rows=[[1,1.555],[1.02,1.575],[1.12,1.6],[.91,1.639],[.35,1.658],[0,1.66]];
  for(let i=0;i<n;i++){
    for(let j=1;j<rows.length;j++){
      const col=j===1?0x252931:j===2?0x31333b:i%2?0x444649:0x424448;
      const a=p(i,...rows[j-1]),b=p(i+1,...rows[j-1]),c=p(i+1,...rows[j]),d=p(i,...rows[j]);
      tri(a,b,c,col);
      if(j!==rows.length-1)tri(a,c,d,col);
    }
    if (i<2 || i>=n-2) {
      const a=p(i,.91,1.562),b=p(i+1,.91,1.562),c=p(i+1,1,1.557,.046),d=p(i,1,1.557,.046);
      tri(a,b,c,0x21232a);tri(a,c,d,0x21232a);
      tri(c,b,a,0x32353c);tri(d,c,a,0x32353c);
    }
  }
}

// Follow each thigh on its side and blend both between the knees. The
// waist is on the pelvis. Give the lower fold room for the forward step.
function skirt(emit) {
  // centre x/z, radius across/along, angle, height, leg share
  const rings=[
    [.051,-.031,.23,.137,.77,.535,1],
    [.05,-.034,.226,.137,.77,.549,1],
    [.035,-.043,.218,.13,.65,.726,.92],
    [.005,-.072,.17,.127,.45,.87,.27],
    [-.002,-.079,.146,.111,.38,.98,0],
    [-.006,-.065,.134,.095,.28,1.057,0]
  ];
  const count=16;
  function pt(j,i) {
    const [x,z,w,d,r,y,t]=rings[j], a=i*2*Math.PI/count;
    const s=Math.sin(a), u=w*s, v=d*Math.cos(a);
    const front=14, back=17, side=s>0?front:back;
    const blend=.5+.5*Math.min(1,Math.abs(s)*2);
    const bone=t<.5?[side,1-t]:blend<t?[(side<<8)|(s>0?back:front),blend]:[side<<8,t];
    return [x+u*Math.cos(r)+v*Math.sin(r), y, z+v*Math.cos(r)-u*Math.sin(r), ...bone];
  }
  for(let j=1;j<rings.length;j++)for(let i=0;i<count;i++){
    const a=pt(j-1,i), b=pt(j-1,i+1), c=pt(j,i+1), d=pt(j,i);
    for(const q of [a,b,c,a,c,d])emit(q,j===1?.65:i%2?1:.92,13);
  }
}

// Preserve the original vertices in place. New triangles are indexed in
// the same contiguous runs by aKd, so the existing instanced meshes still
// issue exactly one draw per visible body type. No separate accessory pass.
export function tailor(T, base, ids) {
  const {position,normal,color,uv,aKd,aCls}=base.attributes;
  if(!base.index || !aCls || color.itemSize!==3) return base;
  const P=[],N=[],C=[],U=[],K=[],A=[],I=[],groups=ids.map(()=>[]);
  const nv=position.count, rgb=new T.Color();
  const index=base.index.array, classes=aCls.array.slice(), shades=color.array.slice(), points=position.array.slice();
  for(let n=0;n<index.length;n+=3){
    const i=index[n],j=index[n+1],l=index[n+2],k=aKd.getX(i);
    if(ids[k]==='kr-office-f' && classes[i]===4 && Math.min(position.getY(i),position.getY(j),position.getY(l))>.53)continue;
    // This cap was fitted below the crown of the children's haircut.
    if(ids[k]==='kr-child-boy' && !classes[i] && (uv.getX(i)>>8)===5 &&
      position.getY(i)>1.105 && color.getZ(i)>.22)continue;
    groups[k].push(i,j,l);
  }
  for(let i=0;i<nv;i++){
    const id=ids[aKd.getX(i)],bone=uv.getX(i)>>8;
    if(classes[i]===4 && id==='kr-office-f' && position.getY(i)<.78){
      // Taper the original trouser cuff to the calf, about the inclined
      // lower leg axis in the bind pose. Retain its ankle and knee weights.
      const left=bone===14||bone===15, y=position.getY(i);
      const t=Math.max(0,Math.min(1,(y-.13)/.38));
      const x=left?.092+.062*t:-.024-.028*t;
      const z=left?-.2+.073*t:.081+.006*t;
      const f=.57+.17*Math.sin(t*Math.PI);
      points[i*3]=x+(position.getX(i)-x)*f;
      points[i*3+2]=z+(position.getZ(i)-z)*f;
      classes[i]=14;
    }
    if(classes[i]===2 && id==='kr-senior-m' && position.getY(i)>1.55) {
      points[i*3+1]=1.55+(position.getY(i)-1.55)*.53;
      points[i*3]*=.93;
    }
    if(classes[i])continue;
    rgb.fromBufferAttribute(color,i);
    // The work vest panels become a tonally matched buttoned overshirt.
    if(id==='kr-worker' && bone===5 && rgb.b>.05 && position.getY(i)>1.605)
      rgb.setHex(rgb.b>.075?0x40494b:0x2f383c).toArray(shades,i*3);
    if(id==='kr-worker' && rgb.r>.53 && rgb.g<.24 && rgb.b<.025)classes[i]=3;
    if(id==='kr-worker' && rgb.r>.5 && rgb.g>.55 && rgb.b<.1)classes[i]=3;
    if(id.includes('child') && uv.getX(i)===771 && rgb.r>.5 && rgb.b<.24)
      rgb.setHex(rgb.g>.5 ? 0x34456a : 0x6b3946).toArray(shades,i*3);
    if((bone===16||bone===19||bone===15||bone===18) && (id.includes('youth') || id.includes('child')))
      rgb.setHex(rgb.r>.82 && id.includes('child') ? 0x898987 : 0x303842).toArray(shades,i*3);
  }
  const a=new T.Vector3(),b=new T.Vector3(),o=new T.Vector3();
  for(let k=0;k<ids.length;k++){
    for(const i of groups[k])I.push(i);
    const emit=([x,y,z,bones,weight],col,kind)=>{
      I.push(nv+K.length); P.push(x,y,z); U.push(bones,weight); K.push(k);
      if(col<2){C.push(col,col,col);A.push(kind||11);}
      else {rgb.setHex(col);C.push(rgb.r,rgb.g,rgb.b);A.push(kind||10);}
      if(K.length%3===0) {
        o.fromArray(P,P.length-9);
        a.fromArray(P,P.length-6).sub(o);b.fromArray(P,P.length-3).sub(o);
        a.cross(b).normalize();
        for(let j=0;j<3;j++)N.push(a.x,a.y,a.z);
      }
    };
    if(groups[k].length && fitting[ids[k]]) {
      sew(ids[k],base,groups[k],emit);
      if(ids[k]==='kr-senior-m')flatCap(emit);
      if(ids[k]==='kr-office-f')skirt(emit);
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,src,extra] of [['position',points,P],['normal',normal.array,N],
    ['uv',uv.array,U],['aKd',aKd.array,K],['aCls',classes,A],['color',shades,C]]) {
    const data=new Float32Array(src.length+extra.length);
    data.set(src);data.set(extra,src.length);
    g.setAttribute(name,new T.BufferAttribute(data,base.attributes[name].itemSize));
  }
  g.setIndex(I);
  return g;
}
