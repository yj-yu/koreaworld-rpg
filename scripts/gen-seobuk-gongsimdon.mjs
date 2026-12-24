// Suwon Hwaseong northwest watchtower. Tile 5,62 #107 (OSM).
// Storeys and defensive details from 수원 서북공심돈 (2011 designation).
// Door, eaves, arrowslits and colours after Commons Seobugongsimdon.jpg.
// The wall that meets it: scripts/gen-hwaseong-walls.mjs. Rebuild together with node scripts/bake-wall-walks.mjs.
import fs from 'node:fs';
import {finishBrickTower} from './lib/hwaseong-brick.mjs';
import {addBox,addQuad,addTri,addStrut,createHeritageBuilder} from './lib/heritage-park-kit.mjs';
import {writeTemple,templeRoof} from './lib/sansa-halls.mjs';

const id='suwon-seobuk-gongsimdon',name='수원 화성 서북공심돈';
const title='Seobuk Gongsimdon Watchtower, Suwon Hwaseong';
const x=2783.7,z=31140.8,angle=.41;
const b=createHeritageBuilder({waterOpts:{rough:.86,metal:.01}}),uv=[],brickUV=[],lights=[];
const {PI,sin,cos,abs}=Math,both=[-1,1];
const F=5.24,second=F+2.35,third=second+2.17,H=third+2,E=H+.54;
const ash=0xb8aa92,stone=0xa49b89,oak=0x663420,red=0x873427,green=0x205b48,ink=0x211c1b;
const box=(x,y,z,w,h,d,c)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,c);
const quad=(...a)=>addQuad(b,...a),bar=(p,q,r,c)=>addStrut(b,p,q,r,c);
const A=3.35;
// The old wall follows the perimeter of the bastion. Fill its hollow and
// join the gate approach to the east wall with a stone landing inside.
box(0,-1.22,0,6.7,F+1.22,6.7,stone);
box(2.82,-1.22,4.52,8.6,F+.89,4.18,stone);
for(let j=0;j<10;j++){
  const y=F-.32-(j+1)*.59;
  for(let i=0;i<8;i++)box(-.89+i*1.07,y,6.61,1.054,.574,.065,(j+i)%3?stone:ash);
  for(let i=0;i<4;i++)box(7.12,y,3.0+i*1.03,.06,.574,1.015,(j+i)%3?stone:ash);
  // the outer face in the corner between the tower and wall 1, courses broken as in the wall
  for(let i=0,u=3.36;u<7.1;i++){const w=Math.min(7.12-u,.62+.5*((i*7+j*5)%4)/3);box(u+w/2,y,2.41,w-.018,.574,.05,[stone,ash,0x8f8878,0xafa692][(i*3+j*2)%4]);u+=w;}
}
// The south rampart walk sits 52 cm above the east end. Slope
// the coping across the inside corner, clear of the recessed entrance.
const landing=u=>F+.065*(3.4-u);
for(let i=0;i<14;i++){
  const start=b.buckets[0].pos.length,u=2.82+(i-6.5)*8.72/14;
  box(u,F-.34,4.52,8.72/14-.006,.34,4.3,i%3?ash:0xb0a692);
  const pos=b.buckets[0].pos;
  for(let j=start;j<pos.length;j+=3)if(pos[j+1]>F-.01)pos[j+1]=landing(pos[j]);
}
// Returned parapets either side of the junction with wall 1.
for(const [u,v,w,d] of [[-1.26,4.92,.52,2.56],[5.04,2.7,3.63,.51]]){
  const y=landing(u),pos=b.buckets[0].pos,start=pos.length;
  box(u,y-.14,v,w,1.02,d,stone);
  for(const k of [-1,0,1]){
    const a=u+k*w/3,c=v+k*d/3;
    box(a,y+.88,c,w>d?w/3-.18:w,.38,w>d?d:d/3-.16,ash);
    box(a,y+1.26,c,w>d?w/3-.14:w+.058,.083,w>d?d+.058:d/3-.12,0x645d51);
  }
  for(let j=start;j<pos.length;j+=3)pos[j+1]+=landing(pos[j])-y;
}
for(const side of [false,true])for(const s of both){
  const front=!side&&s===1,drains=s===-1;
  const pt=(u,y,d)=>side?[s*d,y,u]:[u,y,s*d];
  const slab=(u,y,d,w,h,l,c)=>box(...pt(u,y,d),side?l:w,h,side?w:l,c);
  // Upright blocks below level courses, with rounded corner returns.
  for(let j=0;j<8;j++){
    const y=j<2?-.92+j*1.18:1.44+(j-2)*(F-1.44)/6;
    const step=j<2?1.18:(F-1.44)/6;
    const edge=3.58-.03*j;
    for(let i=0,a=-3.14;a<3.13;i++){
      const t=Math.min(3.14,a+(j<2?.698:!i&&j%2?.71:1.26));
      slab((a+t)/2,y,edge-.09,t-a-.013,step-.014,.19,[0xad9f88,0xb3a892,0x958c7e,0xaba395][(i+j*3)%4]);
      a=t;
    }
    if(!side)for(let k=0;k<5;k++){
      const p=(n,h)=>pt(s*(3.14+(edge-3.14)*sin(n*PI/10)),h,3.14+(edge-3.14)*cos(n*PI/10));
      // One quarter-round return at each end of the front and back.
      for(const q of both){
        const v=(n,h)=>{const a=p(n,h);a[0]*=q;return a;};
        quad(v(k,y),v(k+1,y),v(k+1,y+step-.014),v(k,y+step-.014),j%2?stone:ash);
      }
    }
  }
  const courses=[[F,second],[second,third],[third,third+.69]];
  for(const [level,[base,top]] of courses.entries()){
    const r=level===2?A-.2:A,inner=r-.41;
    const apertures=[];
    if(level<2){
      for(const u of [-1.72,1.72])apertures.push([u-.13,u+.13,base+.54,base+.77]);
    }
    for(const u of [-2.18,-.93,.93,2.18]){
      const y=level===2?base+.25:base+1.41;
      const a=front&&!level&&u===.93?1.72:u;
      apertures.push([a-.115,a+.115,y,y+.215]);
    }
    if(front&&!level)apertures.push([.27,1.39,F,F+1.89]);
    const points=[-r,r,...apertures.flatMap(a=>a.slice(0,2))].sort((a,b)=>a-b);
    for(let i=1;i<points.length;i++){
      const l=points[i-1],t=points[i],gap=apertures.find(a=>a[0]===l&&a[1]===t);
      for(const [low,high] of gap?[[base,gap[2]],[gap[3],top]]:[[base,top]]){
        if(high-low<.001)continue;
        const corners=[[l,low],[t,low],[t,high],[l,high]];
        quad(...corners.map(([u,y])=>pt(u,y,r)),0xffffff,2);
        for(const [u,y] of corners){
          brickUV.push((u+A)/5.12,(y-F)/2.56);
          lights.push((u+A)/(2*A),(y-F)/7.35);
        }
        const a=Math.max(-inner,l),d=Math.min(inner,t);
        if(d>a)slab((a+d)/2,low,inner,(d-a),high-low,.045,0x392c27);
      }
      if(gap){
        const [, ,y,h]=gap;
        for(const u of [l,t])quad(pt(u,y,r),pt(u,h,r),pt(u,h,inner),pt(u,y,inner),ink);
        for(const v of [y,h])quad(pt(l,v,r),pt(t,v,r),pt(t,v,inner),pt(l,v,inner),0x4c4138);
      }
    }
    slab(0,top-.064,r-.18,2*r+.09,.074,.47,0x534c47);
  }
  // Paired channels on the north and west faces. A recessed rounded
  // sill marks the transition between the brick and stone sections.
  if(drains)for(const u of [-1.34,1.34]){
    slab(u,F-2.54,3.63,.33,2.89,.043,ink);
    for(const k of both)slab(u+k*.215,F-2.54,3.65,.105,2.92,.17,stone);
    const p=i=>pt(u+.21*cos(i*PI/10),F-2.53-.21*sin(i*PI/10),3.66);
    for(let i=0;i<10;i++)bar(p(i),p(i+1),.056,stone);
  }
  // Two timber bays, each with paired black and white circular motifs.
  const sill=third+.68;
  for(const u of [-2.38,0,2.38])slab(u,third,2.38,.222,H-third+.23,.222,red);
  for(const sign of both){
    for(let i=0;i<10;i++)slab(sign*(.222+.215*i),sill,2.38,.211,1.28,.093,i%2?oak:0x733126);
    for(const u of [.71,1.67]){
      for(let i=0;i<32;i++){
        const disc=(dx,r,d,col)=>{
          const p=j=>pt(sign*u+dx+r*cos(j*PI/16),sill+.64+r*sin(j*PI/16),d);
          addTri(b,pt(sign*u+dx,sill+.64,d),p(i),p(i+1),col);
        };
        disc(0,.233,2.434,ink);
        disc(0,.201,2.44,i<16?0xdac7a5:ink);
        disc(i<16?.1:-.1,.1,2.446,i<16?ink:0xdac7a5);
      }
    }
  }
  for(const [j,c] of [red,green,0x39836c,0xd9a549].entries())
    slab(0,H-.218+j*.17,2.42+.11*j,5.19+j*.28,j===3?.036:.148,.31,c);
  for(let i=-4;i<=4;i++)for(let j=0;j<3;j++){
    slab(i*.59,H-.14+j*.178,2.58+j*.18,.144,.16,.48,j===1?red:green);
    slab(i*.59,H-.03+j*.178,2.63+j*.18,.38,.046,.46,0x408877);
  }
}
// The arched timber entrance is offset toward the fortress walk.
box(.83,F,3.21,1.12,1.33,.035,ink);
for(let i=0;i<10;i++){
  const u=(i-4.5)*.112;
  box(.83+u,F,3.27,.109,1.33+Math.sqrt(.565**2-u*u),.096,i%2?oak:0x762f21);
  for(const h of [.26,1.14])box(.83+u,F+h,3.33,.032,.032,.028,ink);
}
for(let i=0;i<18;i++){
  const p=(j,r,d)=>[.83+r*cos(j*PI/18),F+1.33+r*sin(j*PI/18),d];
  quad(p(i,.55,3.39),p(i+1,.55,3.39),p(i+1,.79,3.39),p(i,.79,3.39),i%2?0x756457:0x594940);
  quad(p(i,.55,3.39),p(i+1,.55,3.39),p(i+1,.55,3.27),p(i,.55,3.27),ink);
}
for(const s of both)for(let i=0;i<5;i++)box(.83+s*.675,F+i*.268,3.346,.235,.259,.12,0x695648);
for(const s of both)for(const t of both)box(s*2.66,F,t*2.66,.26,third-F,.26,oak);
for(const y of [second,third,H+.24]){
  box(0,y-.18,0,5.75,.18,5.75,oak);
  for(const s of both)box(s*2.66,y-.4,0,.29,.23,5.67,red);
}
const tile=(a,d,e,f,side)=>{
  if(quad(a,d,e,f,0xffffff,1))for(const [x,,z] of [a,d,e,f])uv.push(...(side?[z/2,x/2]:[x/2,z/2]));
};
templeRoof({b,bar,tile,small:false,X:2.38,Z:2.38,H,E,green,oak,rafters:32,hipWidth:2.16},false,3.77,3.57,13.52);
for(const s of both){
  bar([s*1.61,13.57,0],[s*1.61,13.97,0],.13,ash);
  for(const t of both)bar([s*3.55,E+.63,t*3.29],[s*3.75,E+.92,t*3.55],.09,ink);
}
function finish(doc){
  const {body,roof}=finishBrickTower(doc,brickUV,lights,true);
  const pos=body.getAttribute('POSITION'),wash=body.getAttribute('TEXCOORD_0'),colors=body.getAttribute('COLOR_0');
  for(let i=0;i<pos.getCount();i++){
    const [u,y,v]=pos.getElement(i,[]),[r,g]=colors.getElement(i,[]);
    const edge=Math.max(abs(u),abs(v));
    const gain=y<F?.18+.18*Math.max(0,y/F):y>third?.54:edge<3?.06:.46;
    wash.setElement(i,[Math.max(.008,Math.min(.99,gain*Math.max(r,g))),(g>1.25*r?250:r>1.6*g?254:246)/256]);
  }
  roof.getMaterial().setEmissiveTexture(roof.getMaterial().getBaseColorTexture()).setEmissiveFactor([.14,.16,.19]);
}
const stats=await writeTemple({id,b,uv,F,labels:[''],finishGeometry:finish});
console.log(id,stats.triangles,stats.bytes,stats.maxY);
const read=key=>JSON.parse(fs.readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta'),trees=read('data/landmark-tree-clear');
const o=read('chunks/manifest').origin,lat=+(o.lat-z/o.kz).toFixed(7),lon=+(o.lon+x/o.kx).toFixed(7);
const upsert=(a,v)=>{const i=a.findIndex(t=>t.id===id);if(i<0)a.push(v);else a[i]=v;};
const glb='models/heroes/'+id+'.glb',h=+stats.maxY.toFixed(2);
upsert(world.heroLandmarks,{id,name,gu:'경기 수원시',lat,lon,h,exclusionRadius:10,kr:1,est:1});
world.landmarkDemY[id]=61.82;
const coll=[[-3.56,3.56,-3.56,3.56,h],[-1.48,7.12,2.43,6.61,F]];
upsert(catalog.meta,{id,r:13,far:false,near:620,pre:240,ev:370,approxDims:true,approxFacade:true,emissiveNight:1.18,glb,ry:angle,coll,yOff:0});
const comment='지방 랜드마크 '+name;
trees.circles=trees.circles.filter(c=>c[3]!==comment);
trees.circles.push([lat,lon,8,comment]);
if(!read('i18n/en')[name]){
  const file='public/i18n/en.json';
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
}
for(const [key,data] of [['world-static',world],['landmark-tree-clear',trees]])fs.writeFileSync('public/data/'+key+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
  license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,origin:[lon,lat],
  notes:'Original geometry and textures by scripts/gen-seobuk-gongsimdon.mjs. KR tile 5,62 (OSM contributors, ODbL). References https://ko.wikipedia.org/wiki/수원_서북공심돈 and Commons Seobugongsimdon.jpg. Estimated roof slopes, landing, foundations and lighting. Exterior collision only.'},null,2)+'\n');
