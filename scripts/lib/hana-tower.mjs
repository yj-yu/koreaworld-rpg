// Hana Bank head office on Euljiro (2017) in fine detail: a sheer wall of blue mirror glass in panes of about 1.5 by 2 m,
// a round south east corner, a deep dark slot with one pale fin beside it, an open metal frame that rises over the corner,
// and a tall lobby of green glass.
// The outline is mapped. Pane size, slot, frame and lobby follow three photographs on Wikimedia Commons (looked at, never
// copied): Seoul_CBD_along_Euljiro_near_Lotte_Hotel_Seoul, Seoul_CBD_along_Euljiro_near_Euljiro_1-ga_Station and
// KEB하나은행_을지로_신축본점. The upright stripes on the south wall there are the hotel opposite, mirrored in the glass, so
// they are not built. Storey heights, the west and north walls, the roof, the doors and lit rooms are estimates.
// The screen for advertising is left out.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair, width } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { heightAt } from '../bake-props.mjs';

const {floor,round,min,max,hypot}=Math;
// Heights over the middle of the lot, which lies 1.9 m above the pavement of Euljiro.
export const FOOT=-1.9, LOBBY=FOOT+11.6, F=4, N=22, TOP=LOBBY+N*F, LOW=FOOT+105.4, HIGH=FOOT+110;
const ROW=F/2, PANE=1.52, PEAK=[16.5,14.9];
// Metres east and south of the middle of the lot, clockwise on the map.
const ARC=Array.from({length:12},(_,i)=>{const t=i/11,q=1-t,w=[q*q*q,3*q*q*t,3*q*t*t,t*t*t],P=[[18.5,6.5],[18.2,13.5],[15.5,17.6],[8.6,17.7]];return [0,1].map(a=>+P.reduce((s,p,n)=>s+w[n]*p[a],0).toFixed(3));});
const SLOT=[[8.55,16.5],[4.75,16]];
export const PLAN=[[-23.9,-22.6],[1.7,-23.1],[1.7,-23.8],[16.9,-24],[16.2,-4.3],[18.8,-4.2],...ARC,...SLOT,[4.7,17.35],[.3,16.6],[-22,16.4],[-24.1,13.9]];
const SOUTH=PLAN.length-3, SLIT=PLAN.length-6;    // the long south wall and the back of the slot
const crest=([x,z])=>{const t=max(0,1-hypot(x-PEAK[0],z-PEAK[1])/25);return LOW+(HIGH-LOW)*t*t*(3-2*t);};

export async function hanaTower(site) {
  const k=civicKit(site,[['trim',[168,176,176]],['frame',[52,68,80]],['steel',[134,148,156]],['black',[20,28,34]],['fin',[196,202,202]],['rail',[112,130,142]],['name',[226,230,230],[206,220,218]],['mint',[24,128,104],[52,176,146]],['gloom',[34,44,54]],['green',[96,120,112]],['joint',[70,88,102]]],
    {glass:0x86a49a,opacity:.42,lights:2,units:290,rough:.34});
  const {cell,uv,png,strip,roof,put,world,detail,pane,beam,face,write}=k;
  const G=(x,z)=>heightAt(x,z)-site.dem;

  // Eight panes across, two storeys of two rows. The glass is a mirror by day: darker sheets, which show the
  // street, hang low and paler ones, which show the sky, hang high. Every pane leans a little, so the tone steps
  // from one to the next. By night rooms of two to four panes are lit from their ceilings.
  const SHEETS=5;
  for(let n=0;n<SHEETS;n++)cell('wall'+n,n<2?0:252,n<2?606+n*109:494+(n-2)*110,248,106,(u,v)=>{
    const a=u*8,b=v*4,c=min(7,floor(a)),r=min(3,floor(b)),x=a-c,y=b-r, bar=x<.045||x>.955||y<.035||y>.965;
    const lean=hash(c+n*8,r+n*4), cloud=.5+.3*Math.sin(c*.9+n*2+r*.5)+.2*Math.sin(c*1.7-r+n);
    let day=mix([80,106,130],[136,162,184],min(1,max(0,.16*n+.2*cloud+.17*lean+.14*(.5-y))));
    if(lean>.9&&x+y*.5<.7)day=mix(day,[176,194,206],.3);
    if(lean<.06)day=mix(day,[58,80,98],.3);
    const storey=floor(r/2), room=floor((c+storey)/3)+n*10+storey*5, on=hash(room,17)>.7, up=r%2===0;
    const lamp=up&&y>.12&&y<.24&&x>.12&&x<.88;
    let night=[7,11,17];
    if(on)night=lamp?[250,244,222]:mix([206,196,164],[104,98,82],up?y*.7:.7+y*.3).map(q=>q*(up?.95:.55)*(.8+.3*hash(c,room)));
    if(on&&!up&&hash(c+n,r+3)>.45&&y<.45)night=[30,30,30];
    return pair(bar?[62,80,94]:day,bar?night.map(q=>q*.4):night);
  });

  const ring=PLAN.map(world), n=ring.length;
  const quad=(s,l,r,y,Y,Yr,d,c)=>face([s.p(l,y,d),s.p(l,Y,d),s.p(r,Yr,d),s.p(r,y,d)],c);
  ring.forEach((p,i)=>{
    const s=strip(p,ring[(i+1)%n]), L=s.length, slit=i===SLIT, cheek=i===SLIT-1||i===SLIT+1, wing=i<5, arc=i>4&&i<SLIT-1;
    const panes=max(1,round(L/PANE)), w=L/panes, [h0,h1]=[crest(PLAN[i]),crest(PLAN[(i+1)%n])];
    // ---- offices ----
    if(cheek)s.surface(0,L,LOBBY,TOP,0,uv('gloom'));
    else {
      for(let j=0;j<N;j+=2)for(let c=0;c<panes;c+=8){
        const m=min(8,panes-c), from=floor(hash(i*5+c,j+3)*(9-m)), sheet=min(SHEETS-1,max(0,round(j/N*3.4-.4+1.1*Math.sin(i*1.3+c*.21+j*.33)+hash(i*3+c,j*7+1)*.5)));
        const name='wall'+sheet; put(s,c*w,(c+m)*w,LOBBY+j*F,LOBBY+(j+2)*F,0,name,from/8,(from+m)/8);
      }
      if(slit)pane([s.p(0,LOBBY,.02),s.p(0,TOP,.02),s.p(L,TOP,.02),s.p(L,LOBBY,.02)],0x2c3c48);
      detail(()=>{
        // Slim posts on every joint and flat rails on every row.
        for(let c=0;c<=panes;c++){const a=c*w;s.extrusion(max(0,a-.03),min(L,a+.03),LOBBY,TOP,0,.075,uv('frame'));}
        for(let r=1;r<N*2;r++)s.surface(0,L,LOBBY+r*ROW-.035,LOBBY+r*ROW+.035,.05,uv(r%2?'joint':'frame'));
        // A few vents stand open under the head of their pane.
        if(!slit&&L>3)for(let q=0;q<L/2.6;q++){
          const c=floor(hash(i,q*3+1)*panes), y=LOBBY+F*(1+floor(hash(q,i+9)*(N-1)))-.12, l=c*w+.08,r=(c+1)*w-.08,o=.24,h=.95;
          face([s.p(l,y-h,o),s.p(l,y,.08),s.p(r,y,.08),s.p(r,y-h,o)],uv('wall1',.02,.1,.3,.45));
          s.surface(l,r,y-h-.1,y-h,.085,uv('black'));
          for(const [a,d] of [[l,1],[r,0]]){const t=[s.p(a,y-h,.05),s.p(a,y,.05),s.p(a,y-h,o)];face(d?t:t.reverse(),uv('frame').slice(0,3));}
        }
      });
    }
    // ---- frame round the roof ----
    const back=.35, y=TOP-.02;
    s.extrusion(0,L,TOP-.12,TOP+.55,-.3,.09,uv('steel'));
    if(arc||cheek||slit){
      // Round the corner the glass runs on up to the rail.
      quad(s,0,L,TOP+.5,h0-.2,h1-.2,.02,uv('wall3',0,.12,.05,.2)); face([s.p(L,TOP+.5,-.04),s.p(L,h1-.2,-.04),s.p(0,h0-.2,-.04),s.p(0,TOP+.5,-.04)],uv('joint'));
      detail(()=>{for(let r=1;TOP+r*ROW<min(h0,h1)-.5;r++)s.surface(0,L,TOP+r*ROW-.03,TOP+r*ROW+.03,.05,uv('frame'));});
    }
    const at=(a,Y,d=-back/2)=>s.p(a,Y,d);
    beam(at(0,h0-.18),at(L,h1-.18),.42,'rail');
    if(!arc&&!cheek&&!slit){
      detail(()=>beam(at(0,TOP+2.6),at(L,TOP+2.6),.2,'steel'));
      for(let c=0;c<=panes;c++){
        const a=min(L-.1,max(.1,c*w)), Y=h0+(h1-h0)*a/L-.3, post=()=>beam(at(a,y),at(a,Y),.44,'rail');
        if(c%2)detail(post);else post();
      }
    }
    // ---- lobby ----
    s.surface(0,L,-7,FOOT+.02,0,uv('concrete'));
    s.extrusion(0,L,LOBBY-.5,LOBBY+.05,-.1,.5,uv('trim'));
    s.surface(0,L,FOOT+7,LOBBY-.5,-.05,uv('green'));
    s.extrusion(0,L,FOOT+6.7,FOOT+7.05,-1.1,.32,uv('trim'));
    for(let a=0,q=0;a<L-.05;a+=12,q++)put(s,a,min(L,a+12),FOOT,FOOT+6.7,-1.1,'lobby',0,(min(L,a+12)-a)/12);
    s.cap(0,L,FOOT,-1.1,0,uv('granite'));
    pane([s.p(0,FOOT,0),s.p(0,FOOT+6.7,0),s.p(L,FOOT+6.7,0),s.p(L,FOOT,0)],'glass');
    pane([s.p(0,FOOT+7.05,.12),s.p(0,LOBBY-.5,.12),s.p(L,LOBBY-.5,.12),s.p(L,FOOT+7.05,.12)],'glass');
    detail(()=>{
      for(let c=0;c<=panes;c++){const a=c*w;s.extrusion(max(0,a-.035),min(L,a+.035),FOOT+7.05,LOBBY-.5,.1,.36,uv('green'));
        if(c%2===0||c===panes)s.extrusion(max(0,a-.05),min(L,a+.05),FOOT,FOOT+6.7,-.04,.12,uv('frame'));}
      s.surface(0,L,FOOT+9,FOOT+9.07,.13,uv('frame')); s.surface(0,L,FOOT+3.3,FOOT+3.4,.04,uv('frame'));
      if(L>14)for(let a=3;a<L-2;a+=6){const q=s.p(a,0,-.75);k.drum(q[0],q[2],FOOT,FOOT+6.7,.3,.3,'light',null,8);}
    });
  });
  // The pale fin on the west side of the slot runs from the lobby into the frame.
  {const s=strip(ring[SLIT+2],ring[SLIT+3]);s.extrusion(-.02,.3,LOBBY,TOP+4,-.2,.75,uv('fin'));}
  // The name in plain letters: white on the frame at both far ends, green over the lobby.
  for(const [i,from,y,K,out,ink] of [[SOUTH,-1,TOP+1.5,.235,.3,'name'],[3,1,TOP+1.5,.2,.3,'name'],[SOUTH,1.2,FOOT+8,.125,.45,'mint']]){
    const s=strip(ring[i],ring[i+1]),w=width('하나은행',K),left=from<0?s.length+from:from+w;
    write((m,h)=>s.p(left-m,h,out),'하나은행',K,y,ink);
  }
  // ---- roof ----
  roof(ring,TOP+.3,uv('concrete').slice(0,3));
  const rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(world);
  k.box(rect(-14,-15,8,8),TOP+.3,TOP+3.9,'joint','grey');
  detail(()=>{for(let q=0;q<4;q++)k.box(rect(-21,-17+q*7,-16.5,-12+q*7),TOP+.3,TOP+2.6,'steel','black');k.box(rect(10.5,-18,14.5,-8),TOP+.3,TOP+2.8,'steel','grey');});
  // ---- doors to the street ----
  {
    const [i,a,b]=[SOUTH,8,15], s=strip(ring[i],ring[i+1]);
    s.extrusion(a,b,FOOT+3.5,FOOT+3.85,.05,3,uv('trim'));
    for(const t of [a+.3,b-.3]){const q=s.p(t,FOOT+3.5,2.7);beam([q[0],G(q[0],q[2])-.2,q[2]],q,.16,'steel');}
    for(let d=a+.6;d<b-1.4;d+=1.45){s.surface(d,d+1.3,FOOT+.05,FOOT+2.6,.05,uv('lobby',.12,.2,.2,.9));s.extrusion(d-.05,d+.02,FOOT+.05,FOOT+2.65,.02,.12,uv('fin'));s.surface(d+.08,d+.13,FOOT+.8,FOOT+1.7,.16,uv('fin'));}
    s.extrusion(a+.5,b-.5,FOOT+2.6,FOOT+2.75,.02,.14,uv('fin'));
  }
  const asset=await pack(k,png);
  return {asset,coll:[{pts:PLAN.filter((_,i)=>i<6||i>16||i%3===0),low:-7,h:TOP}]};
}
