// Ewha Womans University Mokdong Hospital: main building and annex in one mesh.
// Outlines are mapped. The ward slab is placed by its roof and shadow on open
// satellite imagery (10 m pixels). The east sides follow one photograph from the
// river road, all other walls, storey heights and lit rooms are estimates.
// The emblem and the slogan on the banner are left out.
import { hash, pack } from './namsan-hotels.mjs';
import { kit, mix, pair, width } from './severance-towers.mjs';
import { each, parts } from './district-offices.mjs';

const {floor,round}=Math;

export async function mokdongHospital(site) {
  const green=[[34,112,86],[16,60,46]];
  const k=kit(site,[['trim',[172,172,168]],['green',...green],['cream',[226,216,190],[250,236,196]],['white',[232,234,232],[236,240,236]],['grey2',[122,124,126]],['panelTop',[132,134,135]]],.8,256), {cell,uv,png,strip,roof,put,box,tiled,write,world,detail}=k;
  const {tops,low}=parts(k,[202,198,190]);
  // Bare concrete: thin joints every 1.2 m and streaks of rain below the edges.
  cell('wall',128,0,124,60,(u,v,i,j)=>pair([184,181,171].map(c=>c*(i%31===0||j%10===0?.9:.95+.05*hash(i>>1,3)+.03*hash(floor(i/31),floor(j/10)))),[4,4,4]));
  // Ward side: windows in pairs between plain piers.
  for(let n=0;n<2;n++)cell('ward'+n,128,64+n*50,124,46,(u,v,i,j)=>{
    const a=i%31, win=a>3&&a<27&&j>10&&j<33, bar=win&&(a===15||j===26);
    if(!win)return pair([184,181,171].map(c=>c*(j<1?.88:.96+.04*hash(i>>1,3))),[4,4,4]);
    let day=mix([96,114,126],[50,62,72],v); if(hash(floor(i/31)+n*5,6)>.6)day=mix(day,[196,198,190],.45);
    return pair(bar?[150,152,150]:day,bar?[6,6,6]:hash(floor(i/31)+n*7,2)>.58?mix([178,170,146],[116,108,86],v):[8,11,15]);
  });
  // Annex: grey panels, a narrow window with a dark vent below in each bay of 2.35 m.
  for(let n=0;n<3;n++)cell('panel'+n,256,n*56,124,52,(u,v,i,j)=>{
    const bay=floor(i/41), a=i%41, win=a>13&&a<27&&j>3&&j<46;
    if(!win){const seam=a===0||a===13||a===27||j<2;return pair((a<13&&hash(bay+n*3,8)>.45?[108,110,113]:[138,140,140]).map(c=>c*(seam?.72:.97+.05*hash(bay*3+n,j>>4))),[4,4,4]);}
    if(j>36)return pair([48,50,54],[4,4,5]);
    let day=mix([110,130,140],[62,78,88],v); if(hash(bay+n*3,5)>.55)day=mix(day,[190,198,196],.4);
    return pair(j===24?[120,124,126]:day,hash(bay+n*7,4)>.6?mix([178,172,150],[112,106,86],v):[8,11,15]);
  });
  cell('glass',384,0,60,100,(u,v,i,j)=>{const bar=i%15===0||j%25===0,vent=j%50>42;return pair(bar?[112,118,120]:vent?[60,64,68]:mix([128,150,158],[84,106,114],hash(floor(i/15),floor(j/25))),bar||vent?[5,5,5]:hash(floor(i/15),floor(j/25)+9)>.6?[120,114,92]:[9,12,15]);});
  cell('mesh',448,0,60,60,(u,v,i,j)=>pair(i%10<2||j%10<2||(i+j)%10<1?green[0]:[70,122,104],i%10<2||j%10<2?[14,48,38]:[8,26,20]));
  cell('sheet',448,64,60,60,(u,v,i)=>pair(green[0].map(c=>c*(i%20===0?.9:1)),green[1]));
  const L=site.levels3;

  // Main building: the podium with its garden roof and the long ward slab.
  const P=site.podium.map(world);
  each(strip,P,s=>{const l=s.length;tiled(s,0,l,L.ground-3,L.ground+4.6,0,'hall',12,7.6);for(let j=0;j<2;j++)tiled(s,0,l,L.ground+4.6+j*4.2,L.ground+8.8+j*4.2,0,(a)=>'ward'+(floor(a/12)%2),12,4.2);tiled(s,0,l,L.ground+13,L.podium,0,'wall',12,6);s.cap(0,l,L.podium,-.35,0,uv('trim'));});
  roof(P,L.podium-.5,tops); each(strip,[...P].reverse(),s=>s.surface(0,s.length,L.podium-.5,L.podium,.35,uv('grey')));
  const W=site.ward.map(world), h=(L.top-4-L.podium)/site.wardFloors;
  each(strip,W,(s,i)=>{
    const l=s.length;
    // Blank ends. The long sides keep a blank stretch of the stair at each end.
    if(i%2){tiled(s,0,l,L.podium-1,L.top,0,'wall',12,6);tiled(s,0,l,L.ground-3,L.podium-1,0,'wall',12,6);}
    else {
      const e=site.blank, n=round((l-2*e)/12), w=(l-2*e)/n;
      for(const [a,b] of [[0,e],[l-e,l]])tiled(s,a,b,i?L.podium-1:L.ground-3,L.top,0,'wall',12,6);
      if(!i)tiled(s,e,l-e,L.ground-3,L.podium,0,'hall',12,7);
      for(let j=0;j<site.wardFloors;j++)tiled(s,e,l-e,L.podium+j*h,L.podium+(j+1)*h,0,a=>'ward'+(hash(round(a),j+i)>.5?1:0),w,h);
      tiled(s,e,l-e,L.top-4,L.top,0,'wall',12,6);
    }
    s.cap(0,l,L.top,-.4,0,uv('trim'));
    if(i===1){ // green band with the name on the river side
      put(s,0,l,L.top-11.5,L.top-.1,.08,'sheet');
      const text='이화의료원', K=.32; write((m,y)=>s.p(l/2+width(text,K)/2-m,y,.14),text,K,L.top-9.4,uv('white',.42,.58,.58,.42));
    }
    if(i===2){const text='이대목동병원', K=.125;write((m,y)=>s.p(s.length*0+width(text,K)+1.5-m,y,.06),text,K,L.top-7.5,uv('trim',.42,.58,.58,.42));}
  });
  roof(W,L.top-.6,uv('green').slice(0,3)); each(strip,[...W].reverse(),s=>s.surface(0,s.length,L.top-.6,L.top,.4,uv('grey')));
  {const q=site.plant.map(world);each(strip,q,s=>tiled(s,0,s.length,L.top-.6,L.top+3.6,0,'wall',12,6));roof(q,L.top+3.6,tops);}

  // Annex: grey block, glass joint, bare stair wall that stands higher.
  const A=site.annex.map(world), J=site.joint.map(world), T=site.stair.map(world), rows=site.annexFloors, r=(L.annex-1.6-L.ground)/rows;
  for(const [q,front] of [[A,true],[site.annexSouth.map(world),false]]){each(strip,q,(s,i)=>{
    const l=s.length, n=Math.max(1,round(l/7.05)), w=l/n;
    tiled(s,0,l,L.ground-3,L.ground,0,'stone',12,5);
    for(let j=0;j<rows;j++)tiled(s,0,l,L.ground+j*r,L.ground+(j+1)*r,0,a=>'panel'+floor(hash(round(a)+i*7,j)*3),w,r);
    // Projecting floor bands and the piers between groups of three windows.
    if(front&&i<2){for(let q=0;q<=n;q++)box(s,Math.max(0,q*w-.35),Math.min(l,q*w+.35),L.ground,L.annex-1.6,0,.3,'grey2');detail(()=>{for(let j=1;j<rows;j+=1)box(s,0,l,L.ground+j*r-.12,L.ground+j*r+.12,0,.2,'grey2');});}
    tiled(s,0,l,L.annex-1.6,L.annex,.1,'panelTop',12,4); s.cap(0,l,L.annex,-.4,.1,uv('trim'));
  });
  roof(q,L.annex-.5,tops);}
  each(strip,J,s=>tiled(s,0,s.length,L.ground-3,L.annex-3,0,'glass',4,8)); roof(J,L.annex-3,tops);
  each(strip,T,(s,i)=>{tiled(s,0,s.length,L.ground-3,L.stair,0,'wall',12,6);}); roof(T,L.stair,tops);
  // Open green frame on the roof that carries the name.
  {const q=site.sign.map(world), y=L.annex-.2, Y=L.annex+7;
    each(strip,q,(s,i)=>{const l=s.length;tiled(s,0,l,y,Y,0,'mesh',3.5,3.5);const back=[...q].reverse();
      if(i===1||i===2){const text=i===1?'이대목동병원':'이화의료원',K=i===1?.215:.2;if(width(text,K)<l)write((m,y)=>s.p(l/2+width(text,K)/2-m,y,.3),text,K,y+2.6,uv('cream',.42,.58,.58,.42));}});
    each(strip,[...q].reverse(),s=>tiled(s,0,s.length,y,Y,0,'mesh',3.5,3.5));}
  const asset=await pack(k,png), under=L.ground-4;
  return {asset,coll:[{pts:site.podium,low:under,h:L.podium},{pts:site.ward,low:under,h:L.top},{pts:site.annex,low:under,h:L.annex},{pts:site.annexSouth,low:under,h:L.annex},{pts:site.joint,low:under,h:L.annex-3},{pts:site.stair,low:under,h:L.stair}]};
}
