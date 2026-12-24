// Seoul Baekje Museum in Olympic Park, Bangi-dong, opened in 2012.
// Sources: OpenStreetMap way 415026027 (plan) and two photographs of the north
// west front on Wikimedia Commons (2013). Both were solved as cameras against
// the plan, most corners within about half a metre, so the heights of the prow,
// the slot, the north wall and the falling stone band of the south arm are read
// from them. Published notes: the outline of a ship, and a sloping roof after
// the Mongchon earthen fortress that visitors walk on.
// Estimates: the street side, the east side and the back (closed stone with
// slits), everything on the roof including its paving and its slope behind the
// front walls, the wall behind the exhibition banner, the lit rooms. The real
// forecourt climbs by about two metres; the map is flat there, so the floor
// levels are pressed together. Emblem and banners are left out. The lift drum
// that some texts mention is not drawn, because no photograph shows its place.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,ceil,min,max,hypot,cos,sin,PI}=Math;
const AT=[12595,5661.8];
// North hull: prow left and right as seen from the forecourt, fold and far end of the north wall.
const PL=[-15.4,-16.3], PR=[-12.6,.9], FO=[3.3,-19.3], FE=[23.8,-37.6], O8=[36.6,-36.5];
const S1=[.1,-.6], S2=[13,-3.5], S3=[22,-14];
// South arm, from the low west tip round to the back. [x, z, top of the wall]
const W=[-65,7.6,2.7], I0=[-53.3,-5,3.9], K=[-44.6,-6.1,4.8], CV=[-37,-5.2,5.3], CC=[-13.8,9.8,10.7], IN=[3.4,3.8,16.2];
const A1=[-53.3,12.8,3.9], A2=[-41.5,18,5.2], A3=[-18,28.5,8.7], A4=[13.2,40.2,12.7], A5=[28,41.8,14], A6=[48.2,20.6,15.4], A7=[61.3,-2.3,16.4], A8=[62.4,-13.6,16.8];
const TOP=23.4, FLOOR=1.5;
const along=(p,q,s,d=0)=>{const l=hypot(q[0]-p[0],q[1]-p[1]),x=(q[0]-p[0])/l,z=(q[1]-p[1])/l;return [p[0]+x*s+z*d,p[1]+z*s-x*d];};
const span=(p,q)=>hypot(q[0]-p[0],q[1]-p[1]);
// End face of the prow: s from its left edge, d out of it.
const E=(s,d=0)=>along(PL,PR,s,-d);
const LB=E(1.5), LT=E(2.4), FT=along(FO,FE,-3), FB=along(FO,FE,-1.4), L1=along(FO,FE,21.9), L2=along(O8,[62.4,-13.6],5);

export function place(heightAt) {
  const [x,z]=AT;
  return {
    id:'baekje-museum',name:'한성백제박물관',english:'Seoul Baekje Museum',gu:'송파구',x,z,h:TOP,r:70,
    levels3:{base:fix(24.1-heightAt(x,z))}, tile:'25_11',
    parcels:[{index:26,was:15.2,h:8,tint:[128,114,100],at:[12595.83,5663.76],
      key:'7fe93f46cab1ee505da6a3e97d763b3de985af09f1c042987a631a5ca7312bd8',
      pts:[[10,12],[40,0],[44,14],[24,31]].map(([a,b])=>[fix(x+a),fix(z+b)])}],
    pins:[{x:fix(x-14),z:fix(z-8),h:TOP,name:'한성백제박물관',english:'Seoul Baekje Museum'}],
  };
}

const glyphs={
  한:[15,'21 61/03 83/34 54 65 56 36 25 34/b0 b7/b3 d3/28 2b bb'],성:[15,'41 06/41 76/94 c4/c0 c6/57 87 99 8b 5b 49 57'],
  백:[15,'11 16 56 51/13 53/90 96/93 c3/c0 c6/28 b8 bc'],제:[15,'11 71/41 08/41 79/67 97/a1 ab/d0 db'],
  박:[15,'21 26 76 71/23 73/b0 b6/b3 d3/28 b8 bc'],물:[14,'21 a1 a4 24 21/06 c6/66 67/28 a8 aa 2a 2c ac'],
  관:[15,'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb'],교:[14,'21 a1 a5/0a ca/46 4a/86 8a'],
  S:[11,'81 21 12 14 25 75 86 89 7a 1a'],E:[10,'91 11 1a 9a/15 75'],O:[11,'21 71 82 89 7a 2a 19 12 21'],U:[11,'11 18 2a 7a 88 81'],L:[10,'11 1a 9a'],
  B:[11,'11 71 82 84 75 15/75 86 89 7a 1a 11'],A:[11,'1a 51 9a/27 77'],K:[11,'11 1a/91 15/46 9a'],J:[10,'71 78 6a 2a 18'],M:[12,'1a 11 56 a1 aa'],' ':[7,''],
  육:[14,'50 70 81 82 73 53 42 41 50/05 c5/45 47/85 87/28 a8 ac'],동:[14,'a1 21 24 a4/64 66/06 c6/57 87 99 8b 5b 49 57'],
};

export async function build(site) {
  const k=kit(site,[['coping',[176,172,163]],['bronze',[104,88,74],[10,8,7]],['brown',[70,58,50],[12,9,7]],['sign',[204,206,205],[196,196,188]],['post',[160,152,142],[26,23,19]],['concrete',[158,154,146]],['rail',[88,90,90]],['mull',[44,48,48],[7,7,7]],['steel',[74,75,76],[196,196,188]]],.72,512);
  const {cell,uv,png,face,detail}=k, {x,z}=site, B=site.levels3.base;
  const pt=(name,u,v)=>uv(name,u,u,1-v,1-v)[0];
  const at=([a,b],y)=>[x+a,B+y,z+b];

  // Split stone in thin layers, 8 by 4 m: 30 courses of rust, tan, cream and grey.
  const tones=[[152,132,110],[134,114,96],[164,144,121],[182,169,148],[142,136,126],[152,121,97],[124,109,96],[196,186,167],[160,139,117],[146,128,111]];
  for(const n of [0,1])cell('stone'+n,n*256,0,252,124,(u,v,i,j)=>{
    const row=floor(j/4), r=hash(row,n*17+5); let a=(i+floor(r*248))%248, c=0;
    while(true){const w=7+floor(21*hash(row*31+c,n+3)); if(a<w||c>40)break; a-=w; c++;}
    const t=tones[floor(hash(c*7+row*13,n+11)*10)], shade=(j%4===3?.74:j%4===0?1.04:.98)*(a===0?.72:1)*(.88+.22*hash(i,j+n*200));
    return pair(mix(t,[152,136,118],.25).map(q=>q*shade),[4,3,3]);
  });
  // Lobby glass, 8.4 by 7.2 m: four panes across and three up.
  for(let n=0;n<3;n++)cell('glass'+n,n*128,128,124,108,(u,v,i,j)=>{
    const c=u*4, r=v*3, q=floor(c), w=floor(r), bar=c-q<.05||r-w<.05;
    let day=mix([84,98,96],[42,50,49],v); const h=hash(q+n*5,w+2);
    day=mix(day,[122,140,142],.35*h*(1-v)); if(hash(floor(u*9+v*2),n+8)>.72)day=mix(day,[34,40,38],.4);
    let night=hash(floor(q/2)+n*3,w+7)>.52?mix([206,186,146],[120,104,80],r-w):[14,15,15];
    if(w===0&&night[0]>50&&c%1>.3&&c%1<.4)night=[240,226,190];
    return pair(bar?[48,53,53]:day,bar?[9,9,9]:night);
  });
  // Pale panes with drawn blinds, 8.4 by 7.2 m.
  cell('blind',384,128,124,108,(u,v,i,j)=>{
    const c=u*4, r=v*3, q=floor(c), w=floor(r), bar=c-q<.05||r-w<.05;
    const day=mix([140,154,150],[108,122,116],(r-w)*.6+.4*hash(q,w));
    return pair(bar?[58,64,63]:day,bar?[9,9,9]:hash(q,w+5)>.5?mix([176,164,134],[128,116,92],r-w):[16,18,18]);
  });
  // Slot between the hulls, 9 by 6 m, upright panes only.
  cell('slot',0,240,124,84,(u,v,i,j)=>{
    const c=u*6, q=floor(c), dark=q===1||q===4;
    return pair(c-q<.07?[66,72,72]:dark?[34,40,42]:mix([146,160,160],[112,126,124],v),c-q<.07?[8,8,8]:dark?[10,12,13]:q%3===2?[186,172,136]:[24,25,24]);
  });
  // Brown boards of the soffits, 4.8 by 4.8 m, with a small lamp.
  cell('boards',384,240,128,124,(u,v,i,j)=>{
    const g=i%20<1||j%30<1, d=hypot(i-50,j-45), d2=hypot(i-110,j-105), lamp=min(d,d2)<2.6;
    return pair(lamp?[196,190,176]:g?[104,88,74]:[70,57,48].map(q=>q*(.94+.1*hash(i>>4,j))),lamp?[255,236,190]:min(d,d2)<14?[58,44,28]:[24,18,12]);
  });
  cell('pave',256,240,128,124,(u,v,i,j)=>{
    const row=floor(j/12), g=j%12===0||(i+row%2*20)%40===0;
    return pair([131,127,119].map(q=>q*(g?.8:.95+.08*hash(floor((i+row%2*20)/40),row)+.03*hash(i,j))),[4,4,4]);
  });
  cell('grass',128,240,128,124,(u,v,i,j)=>pair(mix([82,87,60],[114,111,78],.5*hash(i>>1,j>>1)+.3*hash(i>>3,j>>3)+.2*hash(i,j)),[3,4,3]));
  cell('louvre',0,328,60,60,(u,v,i,j)=>pair(i%28<2?[72,64,58]:j%5<2?[84,75,68]:[38,34,32],[5,5,5]));
  cell('metal',64,328,60,60,(u,v,i,j)=>pair([92,80,69].map(q=>q*(i%28===0?.72:.98+.04*hash(i>>3,j>>3))),[8,7,6]));
  // Doors, 6 by 2.6 m.
  cell('doors',0,392,152,68,(u,v,i,j)=>{
    const c=u*6, f=c-floor(c), bar=f<.07||f>.95||v<.05||v>.96, pull=f>.78&&f<.83&&v>.3&&v<.75;
    return pair(pull?[178,176,168]:bar?[92,82,72]:mix([66,76,74],[36,42,41],v),pull?[190,176,140]:bar?[18,15,12]:mix([222,200,156],[146,126,92],v));
  });

  // Draw a polygon given in metres on a surface, cut along the repeats of its texture.
  const clip=(p,axis,c,keep)=>{const o=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length],s=(a[axis]-c)*keep,t=(b[axis]-c)*keep;
    if(s>=-1e-6)o.push(a); if(s>1e-6&&t<-1e-6||s<-1e-6&&t>1e-6){const f=s/(s-t);o.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);}});
    return o.filter((a,i)=>{const b=o[(i+1)%o.length];return hypot(a[0]-b[0],a[1]-b[1])>.012;});};
  const sub=(a,b)=>a.map((v,i)=>v-b[i]), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const put3=(p,t,out)=>{ // one flat face, turned to look along "out"
    for(let i=1;i+1<p.length;i+=2){
      const id=i+2<p.length?[0,i,i+1,i+2]:[0,i,i+1], n=cross(sub(p[i],p[0]),sub(p[i+1],p[0]));
      const q=id.map(j=>p[j]), r=id.map(j=>t[j]);
      if(hypot(...n)<.0016)continue;
      if(n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0){q.reverse();r.reverse();}
      if(q.length===4){const m=cross(sub(q[1],q[0]),sub(q[2],q[0])),o=cross(sub(q[2],q[0]),sub(q[3],q[0]));
        if(hypot(...m)<.0016||hypot(...o)<.0016){for(const s of [[0,1,2],[0,2,3]]){const e=s.map(j=>q[j]);if(hypot(...cross(sub(e[1],e[0]),sub(e[2],e[0])))>.0016)face(e,s.map(j=>r[j]));}continue;}}
      face(q,r);
    }
  };
  const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2;
  const lay=(map,poly,name,w,h,out)=>{
    const us=poly.map(p=>p[0]), vs=poly.map(p=>p[1]);
    if(!w){put3(poly.map(p=>map(...p)),poly.map(()=>uv(name)[0]),out);return;}
    for(let i=floor(min(...us)/w+1e-6);i*w<max(...us)-.01;i++)for(let j=floor(min(...vs)/h+1e-6);j*h<max(...vs)-.01;j++){
      let p=clip(clip(clip(clip(poly,0,i*w,1),0,(i+1)*w,-1),1,j*h,1),1,(j+1)*h,-1);
      if(p.length<3||Math.abs(area(p))<.004)continue;
      const n=typeof name==='function'?name(i,j):name;
      put3(p.map(a=>map(...a)),p.map(([a,b])=>pt(n,a/w-i,b/h-j)),out);
    }
  };
  const stone=(i,j)=>'stone'+(hash(i+3,j+5)>.5?1:0), pane=(i,j)=>'glass'+floor(hash(i+2,j+9)*3);
  // Upright wall from p to q (clockwise ring, so that it looks out). Polygon in metres along it and height.
  const upright=(p,q,poly,name=stone,w=8,h=4,d=0,ink=true)=>{const l=span(p,q),n=[(q[1]-p[1])/l,0,-(q[0]-p[0])/l]; lay((s,y)=>at(along(p,q,s,d),y),poly,name,w,h,n);};
  // The same wall with different feet: bottom p,q and top P,Q may differ, so it leans.
  const lean=(p,q,P,Q,y0,y1,Y0,Y1,name=stone,w=8,h=4)=>{
    const l=span(P,Q), H=(Y0+Y1-y0-y1)/2, n=[Q[1]-P[1],0,P[0]-Q[0]], N=max(1,ceil(l/w)), M=max(1,ceil(H/h));
    const g=(u,v)=>{const a=[0,1].map(i=>p[i]+(q[i]-p[i])*u),b=[0,1].map(i=>P[i]+(Q[i]-P[i])*u),y=y0+(y1-y0)*u,Y=Y0+(Y1-Y0)*u;return at([a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v],y+(Y-y)*v);};
    for(let i=0;i<N;i++)for(let j=0;j<M;j++){const f=min(1,l/N/w),e=min(1,H/M/h),t=typeof name==='function'?name(i,j):name;
      put3([g(i/N,j/M),g((i+1)/N,j/M),g((i+1)/N,(j+1)/M),g(i/N,(j+1)/M)],[pt(t,0,0),pt(t,f,0),pt(t,f,e),pt(t,0,e)],n);}
  };
  // Flat or sloping floor over plan points [x, z, y].
  const deck=(pts,name,w,out=1)=>{for(let i=1;i+1<pts.length;i++){const [a,b,c]=[pts[0],pts[i],pts[i+1]];
    const D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]), gx=((b[2]-a[2])*(c[1]-a[1])-(c[2]-a[2])*(b[1]-a[1]))/D, gz=((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))/D;
    lay((u,v)=>at([u,v],a[2]+gx*(u-a[0])+gz*(v-a[1])),[a,b,c].map(p=>p.slice(0,2)),name,w,w,[0,out,0]);}};
  // Straight bar between two points in space, square in section.
  const bar=(p,q,r,c,three)=>{const v=sub(q,p),l=hypot(...v),d=v.map(e=>e/l),u=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];let a=cross(d,u);const m=hypot(...a);a=a.map(e=>e/m*r);const b=cross(d,a);
    const o=(three?[[1.2,0],[-.6,-1],[-.6,1]]:[[1,1],[1,-1],[-1,-1],[-1,1]]).map(([s,t])=>a.map((e,i)=>e*s+b[i]*t));
    o.forEach((e,i)=>{const f=o[(i+1)%o.length];put3([p,p,q,q].map((g,j)=>g.map((w,n)=>w+[e,f,f,e][j][n])),uv(c),e.map((w,n)=>w+f[n]));});};
  const column=(b,t,y,Y,r=.45,n=12)=>{for(let i=0;i<n;i++){const a=i*2*PI/n,c=(i+1)*2*PI/n,P=(o,e,h)=>at([o[0]+r*cos(e),o[1]+r*sin(e)],h);
    put3([P(b,a,y),P(b,c,y),P(t,c,Y),P(t,a,Y)],uv('post'),[cos((a+c)/2),0,sin((a+c)/2)]);}};
  // Coping and the inner face of a parapet; Y0 and Y1 are its height at p and q.
  const parapet=(p,q,Y0,Y1,down=1.1,t=.45)=>{
    const l=span(p,q), n=[(q[1]-p[1])/l,0,-(q[0]-p[0])/l], g=(s,d,y)=>at(along(p,q,s,d),y);
    put3([g(0,.07,Y0),g(l,.07,Y1),g(l,-t,Y1),g(0,-t,Y0)],uv('coping'),[0,1,0]);
    put3([g(0,.07,Y0-.12),g(l,.07,Y1-.12),g(l,.07,Y1),g(0,.07,Y0)],uv('coping'),n);
    put3([g(0,.07,Y0-.12),g(l,.07,Y1-.12),g(l,0,Y1-.12),g(0,0,Y0-.12)],uv('brown'),[0,-1,0]);
    const m=n.map(v=>-v); lay((s,y)=>g(s,-t,y),[[0,Y0-down-.1],[l,Y1-down-.1],[l,Y1],[0,Y0]],stone,8,4,m);
  };
  const rails=(p,q,y,Y,d=-.2,hgt=1,step=2)=>detail(()=>{const l=span(p,q),n=max(1,Math.round(l/step)),g=(s,h)=>at(along(p,q,s,d),y+(Y-y)*s/l+h);
    for(let i=0;i<=n;i++)bar(g(l*i/n,0),g(l*i/n,hgt),.026,'rail',1); for(const h of step>2?[.5,hgt]:[.36,.68,hgt])bar(g(0,h),g(l,h),h===hgt?.036:.02,'rail',1);});
  const text=(map,word,y,size,ink)=>{let u=0;for(const c of word){const [step,lines]=glyphs[c];for(const line of lines.split('/'))for(const q of signStrips(line,.8))face(q.map(([a,b])=>map((u+a)*size,y+(12+b)*size)),uv(ink));u+=step;}};

  // Prow. Face coordinates: metres from its left edge as seen, height.
  const west=[E(0,1)[0]-E(0)[0],0,E(0,1)[1]-E(0)[1]], front=(poly,name=stone,w=8,h=4,d=0)=>lay((s,y)=>at(E(s,d),y),poly,name,w,h,west);
  const F1=along(FO,FE,-.3), SE=16.2;            // end of the slot along the north wall
  front([[0,TOP],[17.33,TOP],[17.45,19.9],[.8,19.9]]);
  front([[12.3,19.9],[17.45,19.9],[17.75,7.9],[14.8,7.84],[14.8,13.1]]);
  front([[2.4,15.8],[13.8,15.8],[14.8,13.1],[14.8,7.84],[1.5,7.6]],stone,8,4,-.14);
  const e3=(s,y,d=0)=>at(E(s,d),y);
  // Metal edges of the opening and of the overlapping corner.
  const strap=(s,y,t,Y,r=.075,d=.02,c='bronze')=>bar(e3(s,y,d),e3(t,Y,d),r,c);
  strap(.8,19.9,12.3,19.9); strap(12.3,19.9,14.8,13.1); strap(1.5,7.6,17.75,7.9,.1,-.05); strap(2.4,15.82,13.8,15.82,.06,-.14,'coping');
  put3([e3(14.8,13.1),e3(14.8,7.84),e3(14.8,7.84,-.14),e3(14.8,13.1,-.14)],uv('bronze'),[E(0)[0]-E(1)[0],0,E(0)[1]-E(1)[1]]);
  // Side of the upper hull: its foot stands a little in, the roof line runs from the prow to the far end.
  lean(E(.8),F1,PL,FO,19.9,17.7,TOP,22);
  {const l=span(FO,FE); upright(FO,FE,[[-.3,17.7],[SE,14.9],[21.9,14],[l,14],[l,18],[0,22]]);
    bar(at(E(.8),19.9),at(F1,17.7),.075,'bronze'); bar(at(F1,17.7),at(along(FO,FE,SE),14.9),.075,'bronze'); bar(at(L1,14),at(FE,14),.075,'bronze');
    // Lower hull.
    lean(LB,FB,LT,FT,7.6,6.9,15.8,16.3); upright(FO,FE,[[-1.4,6.9],[21.9,6.5],[21.9,14],[SE,14.9],[-3,16.3]]);
    bar(at(LB,7.6),at(FB,6.9),.1,'bronze'); bar(at(FB,6.9),at(L1,6.5),.1,'bronze'); bar(at(LT,15.82),at(FT,16.32),.06,'coping'); bar(at(FT,16.32),at(along(FO,FE,SE),14.92),.06,'coping');}
  // Slot: glass set back, floor and ceiling. The end of the slot comes to a point.
  {const G0=E(12.9,-6.5), G1=E(3.6,-6.5), G2=along(FO,FE,2,-2.2), G3=along(FO,FE,SE,-.4), tip=along(FO,FE,SE);
    const ce=[[...E(.8),19.9],[...E(12.3),19.9],[...G0,19.2],[...G1,19.15]];
    deck(ce,'boards',4.8,-1); deck([[...E(.8),19.9],[...G1,19.15],[...G2,17.7],[...F1,17.7]],'boards',4.8,-1); deck([[...F1,17.7],[...G2,17.7],[...G3,14.95],[...tip,14.9]],'boards',4.8,-1);
    // Terrace behind the lower panel and the sloping sill of the slot.
    deck([[...LT,14.7],[...E(14.4),14.7],[...G0,14.7],[...G1,14.7]],'pave',4.8);
    deck([[...LT,15.8],[...G1,14.7],[...G2,16],[...FT,16.3]],'metal',2); deck([[...FT,16.3],[...G2,16],[...G3,14.9],[...tip,14.9]],'metal',2);
    put3([e3(2.4,15.8,-.5),e3(13.8,15.8,-.5),e3(13.8,14.7,-.5),e3(2.4,14.7,-.5)],uv('brown'),west.map(v=>-v)); put3([e3(2.4,15.8,-.14),e3(13.8,15.8,-.14),e3(13.8,15.8,-.5),e3(2.4,15.8,-.5)],uv('coping'),[0,1,0]);
    const gl=(p,q,y0,y1,Y0,Y1,name,w,h)=>{const l=span(p,q),n=[q[1]-p[1],0,p[0]-q[0]];lay((s,y)=>at(along(p,q,s),y),[[0,y0],[l,y1],[l,Y1],[0,Y0]],name,w,h,n);};
    gl(G0,G1,14.7,14.7,19.25,19.2,pane,8.4,7.2); gl(G1,G2,14.7,16,19.2,17.75,'slot',9,6); gl(G2,G3,16,14.88,17.75,14.98,'slot',9,6);
    // Closed right cheek of the opening.
    put3([e3(12.3,19.95),e3(14.8,13.1),at(G0,14.6),at(G0,19.3)],uv('brown'),[E(0)[0]-E(1)[0],0,E(0)[1]-E(1)[1]]);
    detail(()=>{for(let i=0;i<=5;i++){const p=[0,1].map(j=>G0[j]+(G1[j]-G0[j])*i/5);bar(at(along(G0,G1,span(G0,G1)*i/5,.05),14.7),at(along(G0,G1,span(G0,G1)*i/5,.05),19.2),.045,'mull',1);}
      bar(at(along(G0,G1,0,.05),17),at(along(G0,G1,span(G0,G1),.05),17),.04,'mull',1);});
    rails(E(14,-.4),E(2.8,-.4),15.8,15.8,0,.35);
  }
  // Underside of the lower hull with its lamps.
  deck([[...LB,7.6],[...E(17.75),7.9],[...S1,7.5],[...FB,6.9]],'boards',4.8,-1);
  // South wall of the hull and the step down to the walk on the roof.
  {const l=span(S1,PR); lean(S1,E(17.75),S1,PR,7.5,7.9,22.3,TOP); upright(S2,S1,[[0,12],[span(S1,S2),12],[span(S1,S2),22.3],[0,21.2]]); upright(S3,S2,[[0,14.6],[span(S3,S2),13],[span(S3,S2),21.2],[0,19.6]]); upright(O8,S3,[[0,16],[span(O8,S3),14.6],[span(O8,S3),19.6],[0,17.8]]);
    bar(at(S1,7.5),at(E(17.75),7.9),.1,'bronze');}
  // Its roof lies behind parapets.
  const hull=[[PL,TOP],[FO,22],[FE,18],[O8,17.8],[S3,19.6],[S2,21.2],[S1,22.3],[PR,TOP]];
  hull.forEach(([p,Y],i)=>{const [q,Y2]=hull[(i+1)%8];parapet(p,q,Y,Y2);});
  const low=([p,Y])=>[...p,Y-1.1], [hPL,hFO,hFE,hO8,hS3,hS2,hS1,hPR]=hull.map(low);
  for(const t of [[hPL,hFO,hS1,hPR],[hFO,hS2,hS1],[hFO,hS3,hS2],[hFO,hFE,hS3],[hFE,hO8,hS3]])deck(t,'pave',8);

  // South arm: stone band over glass towards the forecourt, stone down to the ground elsewhere.
  const wall=(p,q,low0,low1,name)=>upright(p,q,[[0,low0],[span(p,q),low1],[span(p,q),q[2]],[0,p[2]]],name);
  {wall(CC,IN,7.2,13.2); wall(CV,CC,3.2,7.2); wall(K,CV,1.8,3.2); wall(I0,K,-4,-4); wall(W,I0,-4,-4);
    for(const [p,q,a,b] of [[CC,IN,7.2,13.2],[CV,CC,3.2,7.2],[K,CV,1.8,3.2]])bar(at(along(p,q,0,.02),a),at(along(p,q,span(p,q),.02),b),.07,'bronze');}
  upright(IN,S1,[[0,13.2],[span(S1,IN),12.4],[span(S1,IN),17],[0,16.2]]); parapet(IN,S1,16.2,17,2);
  for(const [p,q] of [[CC,IN],[CV,CC],[K,CV],[I0,K],[W,I0]])parapet(p,q,p[2],q[2],q===IN?1.5:1.1);
  rails(CV,CC,CV[2],CC[2]); rails(K,CV,K[2],CV[2]); rails(I0,K,I0[2],K[2]);
  // Glass below the band, a little behind it, with a skirting of metal.
  const glazed=(p,q,a,b,y0=0,name=pane,d=-.3,p0=0,p1=span(p,q))=>{const g=s=>a+(b-a)*(s/span(p,q));
    upright(p,q,[[p0,y0+.35],[p1,y0+.35],[p1,g(p1)],[p0,g(p0)]],name,8.4,7.2,d); upright(p,q,[[p0,y0-4],[p1,y0-4],[p1,y0+.35],[p0,y0+.35]],'metal',2,2,d+.05);
    put3([at(along(p,q,p0,d),g(p0)),at(along(p,q,p1,d),g(p1)),at(along(p,q,p1),g(p1)),at(along(p,q,p0),g(p0))],uv('brown'),[0,-1,0]);
    detail(()=>{for(let i=ceil(p0/2.1);i*2.1<=p1;i++)bar(at(along(p,q,i*2.1+.05,d+.04),y0+.35),at(along(p,q,i*2.1+.05,d+.04),g(i*2.1)),.035,'mull',1);
      for(let j=1;j<6;j++){const y=j*2.4+.05; if(y<y0+.5)continue; if(y>=max(g(p0),g(p1))-.1)continue; const c=(y-a)/(b-a)*span(p,q), e0=b>a?max(p0,c):p0, e1=b<a?min(p1,c):p1; if(e1-e0>.3)bar(at(along(p,q,e0,d+.04),y),at(along(p,q,e1,d+.04),y),.035,'mull',1);}});};
  glazed(IN,S1,13.2,12.4,0,pane,-.3,-.6,span(IN,S1)+.3); glazed(CC,IN,7.2,13.2,0,pane,-.3,-.6,span(CC,IN)+.6); glazed(CV,CC,3.2,7.2,0,pane,-.3,0,span(CV,CC)+.6); glazed(K,CV,1.8,3.2,0,'blind');
  // Lobby under the prow, and the glass of the north side.
  {const a=along(FO,FE,.6,-.9), b=S1, y=FLOOR; upright(b,a,[[-.8,y],[span(b,a)+.3,y],[span(b,a)+.3,7.9],[-.8,7.9]],pane,8.4,7.9);
    glazed(FO,FE,6.75,6.4,.6,pane,-.9,.6,16.4);
    const s=along(FO,FE,16.4,-.9), t=along(FO,FE,16.4,-5), u=along(FO,FE,21.9,-5);
    upright(s,t,[[0,-4],[4.1,-4],[4.1,6.8],[0,6.8]],'metal',2,2); upright(t,u,[[0,-4],[5.5,-4],[5.5,6.8],[0,6.8]],stone); upright(u,L1,[[0,-4],[5,-4],[5,6.6],[0,6.8]]); deck([[...s,6.6],[...L1,6.5],[...u,6.8],[...t,6.8]],'boards',4.8,-1); deck([[...s,.02],[...L1,.02],[...u,.02],[...t,.02]],'pave',4.8);
  }
  const doors=(p,q,s,t,y,Y,d,n=1)=>{const l=span(p,q),o=[(q[1]-p[1])/l,0,-(q[0]-p[0])/l],g=(a,h,e)=>at(along(p,q,a,e),h);
    for(let i=0;i<n;i++){const a=s+(t-s)*i/n,b=s+(t-s)*(i+1)/n;put3([g(a,y,d),g(b,y,d),g(b,Y,d),g(a,Y,d)],[pt('doors',0,0),pt('doors',1,0),pt('doors',1,1),pt('doors',0,1)],o);}
    for(const [a,b,h,H] of [[s-.18,s,y,Y+.3],[t,t+.18,y,Y+.3],[s,t,Y,Y+.3]]){put3([g(a,h,d+.18),g(b,h,d+.18),g(b,H,d+.18),g(a,H,d+.18)],uv('bronze'),o);
      put3([g(a,H,d+.18),g(b,H,d+.18),g(b,H,d-.3),g(a,H,d-.3)],uv('bronze'),[0,1,0]);}
    for(const [a,c] of [[s-.18,-1],[s,1],[t,-1],[t+.18,1]])put3([g(a,y,d+.18),g(a,y,d-.1),g(a,Y,d-.1),g(a,Y,d+.18)],uv('bronze'),[(q[0]-p[0])*c,0,(q[1]-p[1])*c]);
    put3([g(s,Y,d),g(t,Y,d),g(t,Y,d+.18),g(s,Y,d+.18)],uv('brown'),[0,-1,0]);};
  const LA=along(FO,FE,.6,-.9);
  doors(S1,LA,6.2,12.2,FLOOR,FLOOR+2.6,.3);
  detail(()=>{const l=span(S1,LA);for(let i=1;i*2.1<l;i++)bar(at(along(S1,LA,i*2.1,.04),i>2&&i<6?FLOOR+2.9:FLOOR),at(along(S1,LA,i*2.1,.04),7.2),.04,'mull',1);bar(at(along(S1,LA,0,.04),4.85),at(along(S1,LA,l,.04),4.85),.04,'mull',1);});

  // Terrace under the prow, its ramp to the north, the grass bank and the kerb wall.
  const T1=[-13.2,-17.6], T2=[-13.6,-3.2], T3=[-9.6,-1.4], G=-.1;
  deck([[...LA,FLOOR],[...S1,FLOOR],[...T3,FLOOR],[...T2,FLOOR],[...T1,FLOOR]],'pave',4.8);
  {const n1=[-10.6,-27.4], n2=[1,-26.4], N1=along(FO,FE,2.6,-.85); deck([[...T1,FLOOR],[...LA,FLOOR],[...N1,FLOOR],[...n2,-1.05],[...n1,-1.05]],'pave',4.8);
    const w=(p,q,a,b)=>{const l=span(p,q);upright(p,q,[[0,-4],[l,-4],[l,b],[0,a]],'concrete',0,0);};
    w(T1,n1,FLOOR+.12,-.9); w(n2,N1,-1,FLOOR); w(n1,n2,-1.05,-1.05);
    const inn=(p,q,a,b)=>{const c=at(p,a),d=at(q,b),n=[p[1]-q[1],0,q[0]-p[0]];put3([at(p,a-.12),at(q,b-.12),d,c],uv('concrete'),n);};
    rails(T1,n1,FLOOR+.1,-.92,-.1,.95);
    // Bank of grass from the terrace down to the forecourt, and the wedge wall towards the lower door.
    const g1=[-20.4,-19.4], g2=[-21.2,-4.6]; deck([[...T1,FLOOR],[...T2,FLOOR],[...g2,G-.15],[...g1,G-.6]],'grass',5);
    upright(g1,T1,[[0,-4],[span(g1,T1),-4],[span(g1,T1),FLOOR+.12],[0,-.5]],'concrete',0,0);
    upright(T2,g2,[[0,-4],[span(T2,g2),-4],[span(T2,g2),.05],[0,FLOOR+.25]],'concrete',0,0);
    const cap=(p,q,a,b,t)=>{const h=along(p,q,0,-t),i=along(p,q,span(p,q),-t);put3([at(p,a),at(q,b),at(i,b),at(h,a)],uv('coping'),[0,1,0]);upright(i,h,[[0,b-.5],[span(p,q),a-.5],[span(p,q),a],[0,b]],'concrete',0,0);};
    cap(T2,g2,FLOOR+.25,.05,.35);
    upright(T3,T2,[[0,-4],[span(T3,T2),-4],[span(T3,T2),FLOOR],[0,FLOOR]],'concrete',0,0);
    rails(T3,T2,FLOOR,FLOOR,-.12,1);
  }
  // Education wing: pale glass box on louvres, then doors under a bronze canopy with a terrace on it.
  {const Q0=[-9.6,-1.4], Q1=[-12.1,9.2], l=span(Q1,Q0), box=l-4.4, y=3.5;
    const M0=along(Q1,Q0,box);                     // left edge of the box as seen is Q0
    upright(Q1,Q0,[[box,1.6],[l,1.6],[l,5],[box,5]],'blind',8.4,7.2); upright(Q1,Q0,[[box,1.25],[l,1.25],[l,1.6],[box,1.6]],'metal',2,2); upright(Q1,Q0,[[box,-3],[l,-3],[l,1.25],[box,1.25]],'louvre',2,2);
    const R0=[-2.4,-1]; upright(Q0,R0,[[0,1],[span(Q0,R0),1],[span(Q0,R0),5],[0,5]],'blind',8.4,7.2);
    const R2=along(CC,IN,span(IN,CC)-7.4,-.2); upright(R2,M0,[[0,y],[span(R2,M0),y],[span(R2,M0),5],[0,5]],'blind',8.4,7.2);
    deck([[...M0,5],[...Q0,5],[...R0,5],[...S1,5],[...IN.slice(0,2),5],[...R2,5]],'metal',2);
    for(const [p,q] of [[M0,Q0],[Q0,R0],[R2,M0]])bar(at(p,5),at(q,5),.1,'bronze'); bar(at(M0,1.6),at(M0,5),.05,'mull');
    // Canopy.
    const f=along(Q1,Q0,0,.9), h=along(Q1,Q0,box,.9), n=span(f,h);
    upright(f,h,[[0,2.65],[n,2.65],[n,y],[0,y]],'metal',2,2); put3([at(h,2.65),at(M0,2.65),at(M0,y),at(h,y)],uv('bronze'),[M0[0]-Q1[0],0,M0[1]-Q1[1]]); 
    const ri=along(Q1,Q0,0,-1.6), rj=along(Q1,Q0,box,-1.6); deck([[...f,2.65],[...h,2.65],[...rj,2.65],[...ri,2.65]],'boards',4.8,-1); deck([[...f,y],[...h,y],[...M0,y],[...R2,y],[...Q1,y]],'pave',4.8);
    deck([[...f,.08],[...h,.08],[...rj,.08],[...ri,.08]],'pave',4.8); upright(M0,rj,[[0,-1],[1.6,-1],[1.6,2.65],[0,2.65]],'metal',2,2); upright(f,h,[[0,-3],[n,-3],[n,.08],[0,.08]],'concrete',0,0);
    upright(ri,rj,[[0,.08],[box,.08],[box,2.65],[0,2.65]],'metal',2,2); doors(ri,rj,.5,box-.6,.08,2.45,.12);
    rails(f,h,y,y,-.1,1.05);
    text((a,h2)=>at(along(Q1,Q0,box*.62-a,.94),h2),'교육동',2.82,.036,'sign');
  }
  // Columns: two under the corners of the prow, an upright and a leaning one at the north side.
  column(E(3.1,-2.2),E(3.1,-2.2),FLOOR,7.75,.5); column(E(14.6,-4.2),E(14.6,-4.2),5,7.8,.45); column(E(2.7,-10.6),E(2.7,-10.6),FLOOR,7.4,.42); column(E(4.1,-12.2),E(2.6,-13.2),FLOOR,7.4,.42);
  for(const s of [6.5])column(along(CC,IN,span(IN,CC)-s,-1.6),along(CC,IN,span(IN,CC)-s,-1.6),0,10.5,.42,8);

  // Stone behind the overhanging far end, and the walls round the back.
  upright(L1,L2,[[0,-5],[span(L1,L2),-5],[span(L1,L2),14],[0,14]]); deck([[...L1,14],[...FE,14],[...O8,14],[...L2,14]],'boards',4.8,-1);
  {const l=span(FE,O8); upright(FE,O8,[[0,14],[l,14],[l,17.8],[0,18]]); upright(L1,L2,[[2.5,1.2],[13.5,1.2],[13.5,2.6],[2.5,3.4]],'slot',9,6,.03);}
  const ring=[[...O8,17.8],A8,A7,A6,A5,A4,A3,A2,A1,W];
  // Slits: [wall, from, to, foot and head at each end].
  const slits={1:[[2,9.5,5,5,7,6.2]],2:[[4,22,7.6,9.4,9,10]],3:[[3,26,4.4,6.8,7.4,8]],4:[[2,13,3.4,3.4,5.6,5.6]],5:[[3,30,3.2,4,6.6,5]],6:[[2,24,3,3,5.2,3.9]]};
  ring.forEach((p,i)=>{if(i===ring.length-1)return; const q=ring[i+1], l=span(p,q); parapet(p,q,p[2],q[2]);
    if(i===0){upright(p,q,[[0,14],[5,14],[5,q[2]*5/l+p[2]*(1-5/l)],[0,p[2]]]); upright(p,q,[[5,-5],[l,-5],[l,q[2]],[5,q[2]*5/l+p[2]*(1-5/l)]]);}
    else upright(p,q,[[0,-5],[l,-5],[l,q[2]],[0,p[2]]]);
    for(const [a,b,y0,y1,Y0,Y1] of slits[i]??[]){upright(p,q,[[a,y0],[b,y1],[b,Y1],[a,Y0]],'slot',9,6,.03);
      const c=[[a,y0],[b,y1],[b,Y1],[a,Y0]].map(([s,y])=>at(along(p,q,s,.06),y)); c.forEach((e,j)=>bar(e,c[(j+1)%4],.09,'bronze'));}
    if(i>0&&i<8)rails(p,q,p[2],q[2],-.2,1,4.8);
  });
  // The walk on the roof. A strip of grass lies along its outer edge.
  {const d=(p,o=1.1)=>[p[0],p[1],p[2]-o], m=(p,q,f)=>p.map((v,i)=>v+(q[i]-v)*f);
    const s2=[...S2,14.6], s3=[...S3,16.1], o8=[...O8,16.7], rows=[[d(I0),d(A1)],[d(K),d(A2)],[d(CV),m(d(A2),d(A3),.3)],[d(CC),d(A3)],[d(IN,2.2),d(A4)],[s2,d(A5)],[s3,d(A6)],[s3,d(A7)],[s3,d(A8)],[s3,o8]];
    deck([d(W),d(A1),d(I0)],'grass',12); deck([d(IN,2.2),s2,[...S1,14.3]],'pave',8);
    rows.slice(1).forEach(([b,q],i)=>{const [a,p]=rows[i], f=.52, P=m(a,p,f),Q=m(b,q,f);
      deck(a===b?[a,P,Q]:[a,P,Q,b],'pave',8); deck([P,p,q,Q],'grass',12);
      if(i>0){put3([at(P,P[2]-.1),at(Q,Q[2]-.1),at(Q,Q[2]+.12),at(P,P[2]+.12)],uv('coping'),[a[0]-p[0],0,a[1]-p[1]]);put3([at(P,P[2]+.12),at(Q,Q[2]+.12),at(m(Q,q,.03),Q[2]+.12),at(m(P,p,.03),P[2]+.12)],uv('coping'),[0,1,0]);}});
    // Rooflight over the lobby, by the step of the hull.
    const a=along(S2,S3,1,-.9),b=along(S2,S3,12,-.9),c=along(S2,S3,12,-3.4),e=along(S2,S3,1,-3.4), y0=14.55,y1=15.95;
    const g=[[a,y0+1.1],[b,y1+1.1],[c,y1+.5],[e,y0+.5]]; put3(g.map(([p,y])=>at(p,y)),[pt('blind',0,1),pt('blind',1,1),pt('blind',1,.66),pt('blind',0,.66)],[0,1,0]);
    g.forEach(([p,y],i)=>{const [q,Y]=g[(i+1)%4];const o=[q[1]-p[1],0,p[0]-q[0]],h=[(a[0]+c[0])/2,(a[1]+c[1])/2],s=((p[0]+q[0])/2-h[0])*o[0]+((p[1]+q[1])/2-h[1])*o[2]>0?1:-1;put3([at(p,y-1.6),at(q,Y-1.6),at(q,Y),at(p,y)],uv('bronze'),o.map(v=>v*s));});
  }
  // Name on the prow and, small, over the lower corner of the north wall.
  text((a,y)=>at(E(11.9+a,.16),y),'한성백제박물관',22.02,.051,'steel');
  text((a,y)=>at(E(12+a,.1),y),'SEOUL BAEKJE MUSEUM',21.58,.0254,'steel');
  {const p=LB,q=FB,l=span(p,q); text((a,y)=>at(along(p,q,3-a,-.05),y),'한성백제박물관',7.95,.022,'steel');}
  // Proud stones that catch the light where one can walk up to the wall.
  detail(()=>{for(const [p,q,n,y0,y1] of [[I0,K,18,.1,3.2],[W,I0,14,.1,2]]){const l=span(p,q);for(let i=0;i<n;i++){const s=.2+hash(i,3)*(l-1.4),y=y0+floor(hash(i,7)*(y1-y0)/.1333)*.1333+.012,w=.4+.5*hash(i,9),t=pt('stone'+i%2,.1+.8*hash(i,2),.1+.8*hash(i,4));
    const g=(a,h,d)=>at(along(p,q,a,d),h),N=[q[1]-p[1],0,p[0]-q[0]],T=[t,t,t,t];put3([g(s,y,.05),g(s+w,y,.05),g(s+w,y+.11,.05),g(s,y+.11,.05)],T,N);put3([g(s,y+.11,0),g(s+w,y+.11,0),g(s+w,y+.11,.05),g(s,y+.11,.05)],T,[0,1,0]);}}});

  const asset=await pack(k,()=>png({colours:72})), P=(...p)=>p.map(a=>[fix(a[0]),fix(a[1])]);
  const sq=([a,b],r)=>P([a-r,b-r],[a+r,b-r],[a+r,b+r],[a-r,b+r]);
  const coll=[
    {pts:P(PL,FO,S1,PR),low:7,h:22.6},{pts:P(FO,FE,O8,S3,S2,S1),low:-5,h:19.6},
    {pts:P(W,I0,A1),low:-5,h:1.9},{pts:P(I0,K,CV,A2,A1),low:-5,h:3.6},{pts:P(CV,CC,A3,A2),low:-5,h:7},{pts:P(CC,IN,A4,A3),low:-5,h:11},{pts:P(IN,S2,A5,A4),low:-5,h:12.8},
    {pts:P(S2,S3,A6,A5),low:-5,h:14.2},{pts:P(S3,O8,A8,A7,A6),low:-5,h:15.6},{pts:P([-9.6,-1.4],S1,IN,CC,[-12.1,9.2]),low:-4,h:3.6},
    {pts:P(LA,S1,[-9.6,-1.4],[-13.6,-3.2],[-13.2,-17.6]),low:-4,h:FLOOR},
    ...[E(3.1,-2.2),E(2.7,-10.6),E(3.4,-12.7)].map(p=>({pts:sq(p,.5),low:-2,h:7.4})),
  ].map(c=>({...c,low:fix(c.low+B),h:fix(c.h+B)}));
  const far=[farBlock([[-14.5,-17],[2,-19.6],[4.5,-1.5],[-12,.5]],TOP-.4,[126,112,98]),farBlock([[3,-19],[23,-36],[37,-20],[17,-3]],18.5,[126,112,98]),
    farBlock([[4,2],[56,-10],[60,8],[8,20]],13.5,[126,114,100]),farBlock([[-14,11],[24,2],[31,30],[-7,38]],11.5,[126,114,100]),farBlock([[-41,-4],[-13,10],[-20,27],[-48,13]],6,[126,114,100])];
  return {asset,coll,far};
}
