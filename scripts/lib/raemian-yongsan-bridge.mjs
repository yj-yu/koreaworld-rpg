// The two halves meet one another under a single mullion. Both ground
// entrances serve the gallery. The glass walls keep the walkway enclosed.
import {soffit} from './yeouido-facades.mjs';
const pale=0xc8cfc9,teal=0x41665e,steel=0x56717a,trim=0x355059;
const f=x=>+x.toFixed(3);
export function link(k){
  const {deck:y,wing}=k.site;
  const a=wing==='A',zero=a?0:Math.hypot(49,66),seam=49.61-zero;
  const end=a?31.74:64.12-zero;
  const x=a?end:seam,X=a?seam:end;
  const z=-1.42,Z=4.89,w=Z-z;
  const low=f(y-.91),ceiling=f(y+3.87),top=f(y+4.82);
  const {rect,roof,uv,strip}=k,slab=rect(x,X,z,Z);
  soffit(k,slab,low,steel);
  // Keep the finished floor continuous under the two landing points.
  // Stretch each module to the spacing of the window bays on that side.
  const count=a?24:20;
  for(let j=0;j<count;j++){
    const l=x+(X-x)*j/count,r=x+(X-x)*(j+1)/count;
    k.face([[l,y,z],[l,y,Z],[r,y,Z],[r,y,z]],uv('paving'));
  }
  soffit(k,slab,ceiling,0xe8e7dc);
  for(const v of [z+1.1,Z-1.1]){
    const bar=(h,w,material)=>k.face(rect(x,X,v-w,v+w).map(([p,q])=>[p,h,q]),material);
    bar(ceiling-.031,.154,trim);
    bar(ceiling-.045,.113,uv('light',.2,.8,.35,.65));
  }
  roof(slab,top,teal);
  // A small overlap is confined to collision volumes. The shop lane
  // below has no lift and no invisible wall running across it.
  const joined=rect(x-(a?0:.052),X+(a?.052:0),z,Z);
  k.volume(joined,low,y,1);
  k.volume(joined,ceiling,top);
  for(const w of [strip([x,z],[X,z]),strip([X,Z],[x,Z])]){
    const {length:l,surface,extrusion:rib,p}=w;
    const n=count/2;
    for(const [b,t] of [[low,y+.37],[ceiling-.24,top]]){
      rib(0,l,b,t,-.22,.12,steel,pale,trim);
      surface(l,0,b,t,-.22,pale);
    }
    k.pane([p(0,y+.28),p(0,ceiling-.15),p(l,ceiling-.15),p(l,y+.28)],0x5a9daa);
    rib(0,l,y+1.05,y+1.14,-.28,-.12,steel,pale);
    surface(l,0,y+1.05,y+1.14,-.28,trim);
    surface(l,0,y+.21,y+.275,-.232,uv('light',.2,.8,.23,.77));
    for(let j=0;j<=n;j++){
      const u=j*l/n,r=j%4?.046:.092;
      if(!a&&Math.abs(p(u,0)[0]-seam)<.01)continue;
      rib(u-r,u+r,y+.37,ceiling-.24,-.175,.11,steel);
      surface(u+r,u-r,y+.37,ceiling-.24,-.175,pale);
    }
    const q=([u,,v])=>[u,v];
    k.volume([p(0,0,-.22),p(l,0,-.22),p(l,0,.12),p(0,0,.12)].map(q),low,top);
  }
  for(let j=0;j<6;j++){
    const u=x+(X-x)*(j+.5)/6;
    roof(rect(u-.056,u+.056,z,Z),top+.031,0x719383);
    k.face(rect(u-.033,u+.033,z+.24,Z-.24).map(([p,q])=>[p,ceiling-.016,q]),0x869998);
  }
  for(const t of [z+.47,Z-.56])roof(rect(x,X,t,t+.09),y+.038,trim);
  // Two stops, the same floor number. Letters inside the span show
  // which of the two lobbies is on the other side of each set of doors.
  const wall=a?strip([x,z],[x,Z]):strip([X,Z],[X,z]);
  const c=w/2;
  wall.surface(0,w,low,top,.028,pale);
  wall.extrusion(c-1.38,c+1.38,y,y+2.69,0,.15,trim);
  for(const d of [-.59,.59])wall.surface(c+d-.573,c+d+.573,y+.04,y+2.51,.173,0x89989a);
  for(const u of [c-.076,c+.076]){
    wall.extrusion(u-.021,u+.021,y+.96,y+1.57,.176,.252,pale);
  }
  wall.surface(c-1.14,c+1.14,y+2.54,y+2.62,.171,uv('light'));
  wall.extrusion(c-.78,c+.78,y+2.78,y+3.68,0,.17,steel);
  k.nameplate(wall,c,y+2.9,.23,.67,wing);
  const bay=a?[26.61,end]:[end,-8.25];
  for(const [i,side] of k.box([...bay,z,Z],low,top,steel,teal).entries()){
    if(i%2)continue;
    const l=side.length;
    side.surface(0,l,y+.27,ceiling-.26,.04,uv('hall',0,.132));
    for(let j=0;j<3;j++){
      const m=l*(j+.5)/3;
      side.extrusion(m-.068,m+.068,y+.27,ceiling-.26,0,.14,pale);
    }
  }
  k.proxy([a?bay[0]:x,a?X:bay[1],z,Z],low,top,steel,0);
  return [f(end+(a?3.08:-3.08)),f((z+Z)/2),20,y];
}
