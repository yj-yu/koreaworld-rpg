// SK Seorin Building (1999) in fine detail: a plain dark tower on a grid of steel, 17 bays by 11, with a column of
// louvres up the middle of the narrow ends and a tall lobby of glass. The outline is mapped. Bays, storeys, louvres,
// roof storey and lobby follow two photographs on Wikimedia Commons (looked at, never copied).
// The north and west walls, paving, planting and lit rooms are estimates. No emblem.
import { hash, pack } from './namsan-hotels.mjs';
import { pair } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { civicYard } from './civic-yard.mjs';
import { heightAt } from '../bake-props.mjs';

const {floor,round,min,max}=Math;
export const LOBBY=9.2, F=4.2, ROWS=34, ROOF=LOBBY+ROWS*F;

export async function skSeorin(site) {
  const k=civicKit(site,[['trim',[84,84,83]],['frame',[68,69,69]],['steel',[74,75,74]],['black',[24,27,30]],['joint',[56,55,53]],['white',[176,176,172]],
    ['bulb',[236,232,216],[255,236,200]],['bark',[116,84,64]],['stone',[150,140,130]]],{glass:0x86a8b6,opacity:.58,lights:2.6,units:190});
  const {cell,uv,png,strip,roof,put,world,detail,pane,corner,hedge,drum}=k;
  // Steel plates of a beam, four bays long, with a joint along the middle and at each column.
  cell('beam1',252,516,248,34,(u,v,i,j)=>pair([84,84,83].map(c=>c*(i%62<1||j===17?.66:j<2?1.12:.96+.05*hash(floor(i/62),j>17?2:1))),[5,5,5]));
  cell('post1',252,552,20,248,(u,v,i,j)=>pair([88,88,87].map(c=>c*(i<1||i>18?.8:j%62<1?.7:.97+.05*hash(floor(j/62),4))),[5,5,5]));
  cell('vent1',276,552,120,84,(u,v,i,j)=>pair([64,61,57].map(c=>c*(j%5<2?.55:1.02)*(i%60<1?.7:1)*(.95+.08*hash(i>>4,floor(j/5)))),[4,4,4]));
  const G=(x,z)=>heightAt(x,z)-site.dem, at=site.at, W=(a,d)=>world(at(a,d)), tops=uv('deck').slice(0,3), wall=(a,d,b,e)=>strip(W(a,d),W(b,e)), ring=(a,b,d,e)=>[W(b,e),W(a,e),W(a,d),W(b,d)];
  const {wide,back}=site, sides=[[wall(0,0,wide,0),17],[wall(wide,0,wide,back),11],[wall(wide,back,0,back),17],[wall(0,back,0,0),11]];
  const SILL=.95, HEAD=3.45, DEEP=.34, HALF=.36;
  sides.forEach(([s,n],m)=>{
    const L=s.length,w=L/n,vent=i=>n===11&&i>3&&i<7, runs=n===11?[[0,4],[7,11]]:[[0,n]];
    for(let j=0;j<ROWS;j++) {
      const y=LOBBY+j*F;
      for(const [p,q] of runs) {
        for(let a=p*w,i=0;a<q*w-.05;a+=12,i++){const e=min(q*w,a+12);put(s,a,e,y+SILL,y+HEAD,-1,'room'+floor(hash(j*3+i,m*5+p)*8),0,(e-a)/12,.06,.72);}
        pane([s.p(p*w,y+SILL,-DEEP),s.p(p*w,y+HEAD,-DEEP),s.p(q*w,y+HEAD,-DEEP),s.p(q*w,y+SILL,-DEEP)],'glass');
        s.cap(p*w,q*w,y+SILL,-1,-DEEP,uv('grey'));
      }
      if(n===11)for(let i=4;i<7;i+=2)put(s,i*w,min(7,i+2)*w,y+SILL,y+HEAD,-DEEP+.05,'vent1',0,i===4?1:.5);
      // Beam over the sill of the next storey, down to the head of this one.
      const lo=j?y+HEAD-F:y-.6,hi=y+SILL;
      for(let i=0;i<n;i+=4){const t=min(4,n-i);put(s,i*w,(i+t)*w,lo,hi,-.05,'beam1',0,t/4);} s.cap(0,L,hi,-DEEP,-.05,uv('trim')); s.cap(0,L,lo,-.05,-DEEP,uv('joint'));
      detail(()=>{for(const h of [y+SILL+.05,y+HEAD-.05])for(const [p,q] of runs)s.surface(p*w,q*w,h-.05,h+.05,-DEEP+.04,uv('frame'));});
    }
    for(let i=0;i<n;i+=4){const t=min(4,n-i);put(s,i*w,(i+t)*w,LOBBY+(ROWS-1)*F+HEAD,ROOF+1.2,-.05,'beam1',0,t/4);} s.cap(0,L,LOBBY+(ROWS-1)*F+HEAD,-.05,-DEEP,uv('joint'));
    // Columns from the ground to the parapet, in three lengths.
    for(let i=0;i<=n;i++) {
      const a=max(0,i*w-HALF),b=min(L,i*w+HALF),cuts=[LOBBY-.6,54,100,ROOF+1.2];
      for(let c=0;c<3;c++){const [y,Y]=[cuts[c],cuts[c+1]];put(s,a,b,y,Y,0,'post1');if(a>0)s.end(a,y,Y,-DEEP,0,uv('frame'));if(b<L)s.end(b,y,Y,0,-DEEP,uv('frame'));}
      if(vent(i-1)||vent(i)||i===0||i===n)continue;
      detail(()=>{for(const c of [a-.05,b+.05])s.surface(c-.05,c+.05,LOBBY+SILL,ROOF-.8,-DEEP+.05,uv('frame'));});
    }
    s.extrusion(0,L,ROOF+1.16,ROOF+1.28,-.4,.04,uv('joint')); 
    // Lobby: glass set back behind free columns.
    s.cap(0,L,LOBBY-.6,0,-2.6,uv('soffit')); s.surface(0,L,-4,.02,.1,uv('concrete'));
    for(let i=0;i<=n;i+=2){const a=max(0,i*w-HALF),b=min(L,i*w+HALF);s.extrusion(a,b,-1,LOBBY-.6,-.72,0,uv('steel'));if(a>0)s.end(a,-1,LOBBY-.6,-.72,0,uv('steel'));if(b<L)s.end(b,-1,LOBBY-.6,0,-.72,uv('steel'));}
  });
  ring(0,wide,0,back).forEach((p,i,q)=>corner(q[(i+3)%4],p,q[(i+1)%4],LOBBY,ROOF,1.35));
  { const r=[...ring(0,wide,0,back)].reverse(); r.forEach((p,i)=>{const s=strip(p,r[(i+1)%4]);s.surface(0,s.length,ROOF,ROOF+1.2,.4,uv('trim'));}); roof(ring(0,wide,0,back),ROOF,tops); }
  { const o=2.6, hall=[[wall(o,o,wide-o,o),0],[wall(wide-o,o,wide-o,back-o),1],[wall(wide-o,back-o,o,back-o),2],[wall(o,back-o,o,o),3]];
    for(const [s,m] of hall) {
      const L=s.length,n=round(L/3.03),H=LOBBY-.6;
      for(let a=0;a<L-.05;a+=12){const e=min(L,a+12);put(s,a,e,.05,4.6,-3.4,'lobby',0,(e-a)/12);s.surface(a,e,4.6,H,-3.4,uv('stone'));}
      s.cap(0,L,.06,-3.4,0,uv('slate',0,1)); s.cap(0,L,H-.02,0,-3.4,uv('soffit'));
      pane([s.p(0,.05,0),s.p(0,H,0),s.p(L,H,0),s.p(L,.05,0)],'dim');
      for(const y of [.15,2.9,5.7,H-.15])s.extrusion(0,L,y-.08,y+.08,-.06,.1,uv('black'));
      for(let i=0;i<=n;i++){const a=L*i/n;s.extrusion(max(0,a-.08),min(L,a+.08),0,H,-.06,.12,uv('black'));}
      detail(()=>{for(let i=0;i<n;i++)s.cap(L*(i+.5)/n-.12,L*(i+.5)/n+.12,H-.04,-1.4,-1.64,uv('bulb'));});
      if(m%2===0){const [x,,z]=s.p(L/2,0,.6);drum(x,z,.02,2.8,1.4,1.4,'lobby','',12);drum(x,z,2.8,3.1,1.5,1.5,'black','black',12);}
      if(m%2){for(let i=4;i<n-3;i+=2)s.extrusion(L*i/n,L*(i+1)/n,.02,2.75,.02,.2,uv('black'));}
    } }
  // Roof storey of louvres, set back from the edge.
  { const q=ring(4,wide-4,5.5,back-5.5),Y=site.h; q.forEach((p,i)=>{const s=strip(p,q[(i+1)%4]),L=s.length,n=round(L/3.03);for(let a=0;a<n;a+=2){const t=min(2,n-a);put(s,L*a/n,L*(a+t)/n,ROOF,Y-.5,0,'vent1',0,t/2);}
      s.extrusion(0,L,Y-.6,Y,-.3,.1,uv('trim'));for(let a=0;a<=n;a++)s.extrusion(max(0,L*a/n-.18),min(L,L*a/n+.18),ROOF,Y-.6,0,.1,uv('trim'));}); roof(q,Y-.02,tops); }
  const {paving,pine}=civicYard(k,G); site.yards.forEach(q=>paving(q.map(p=>W(...p)),'granite'));
  site.beds.forEach(([a,b,d,e],i)=>{const n=max(1,round((b-a)/5));for(let v=0;v<n;v++){const q=ring(a+(b-a)*v/n,a+(b-a)*(v+1)/n,d,e),y=min(...q.map(p=>G(...p)));hedge(q,y-.2,1,i*4+v);}});
  site.pines.forEach((p,i)=>pine(W(...p),p[2],i+2));
  const asset=await pack(k,()=>png({colours:256,dither:.6})), rect=(a,b,d,e)=>[[b,e],[a,e],[a,d],[b,d]].map(p=>at(...p)),o=2.6;
  return {asset,coll:[{pts:rect(o,wide-o,o,back-o),low:-5,h:ROOF},{pts:rect(0,wide,0,back),low:LOBBY-.6,h:ROOF},{pts:rect(4,wide-4,5.5,back-5.5),low:ROOF-1,h:site.h}]};
}
