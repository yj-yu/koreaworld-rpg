// Connect the podiums across the two gaps, following Manguro instead of
// either tower axis. Heights are estimates. The open ground floor keeps
// the original public paths clear beneath the retail gallery.
import { grid } from './saemunan-glass.mjs';

const steel=0x52616c,white=0xd5d3c9,panel=0xb7754d;
const {round,max,atan2,cos,sin}=Math;
// Limits along the parcel sides, measured from the first vertex of each
// side to where the gallery meets it. Keep the remaining outside rail.
const gates={
  A:{9:[11.02],10:[],11:[],12:[0,7.19]},
  B:{0:[0,3.90],10:[8.33],11:[],12:[0,6.82],13:[22.25],14:[],15:[]},
  C:{10:[14.94,30.96]},
};
export function shopRail(k,w,i,top){
  const gate=gates[k.site.wing]?.[i];
  if(!gate)return k.edge(w,0,w.length,top);
  const [from=0,to=w.length]=gate;
  k.edge(w,0,from,top);
  k.edge(w,to,w.length,top);
}

export function terrace(k,top){
  const {site:{x,z,ry,ground,landing}}=k;
  const angle=atan2(37,114)-ry,c=cos(angle),s=sin(angle),h=top+.16;
  const at=([u,v])=>[u*c+v*s,v*c-u*s];
  const rect=(...bounds)=>k.rect(...bounds).map(at);
  const grade=([u,v])=>ground(x+u*cos(ry)+v*sin(ry),z+v*cos(ry)-u*sin(ry))-ground(x,z);
  const low=7.43;
  function arcade(plan,front,l,r,n,b){
    const skin=plan.map(at);
    const sides=k.tier(skin,low,h,0xbab6a1);
    for(const [j,w]of sides.entries()){
      const {length:t,extrusion:rib,surface}=w;
      if(j!==0 && j!==front){
        // The short ends sit inside the adjacent shops.
        surface(0,t,low,h,0,steel);
        continue;
      }
      grid(k,w,0,t,low,h,4,max(1,round(t/2.72)),j,0);
      for(let i=0;i<5;i++){
        const y=low+i*(h-low)/4;
        rib(0,t,y-(i===0?0:.84),y+(i===0?.58:0),-.04,.29,i===4?panel:white,white,steel);
      }
      if(t>12){
        const columns=round(t/6.8);
        for(let i=0;i<columns;i++){
          const u=t*(i+.5)/columns;
          rib(u-.23,u+.23,low,h,-.02,.41,steel,white,steel);
        }
      }
      surface(0,t,h-.39,h-.3,.322,k.uv('light'));
      k.edge(w,.64,t-.64,h,.92);
    }
    const [u,v]=at([(l+r)/2,(n+b)/2]),a=(r-l)/2,d=(b-n)/2;
    k.diagonal([u-a,u+a,v-d,v+d],low,h,white,angle);
    return sides;
  }
  // Follow each sawtooth wall for a metre inside its edge. The returned
  // shop rail meets the long balcony rail without cutting across the path.
  const wings=arcade([[-88.35,-4],[-29.11,-4],[-31.35,-.85],[-18.52,10.78],[-22.13,14.86],
    [-14.58,22],[-98.36,22],[-92.41,17.99],[-98.98,13.65],[-84.36,.31]],5,-94,-23,-4,22);
  arcade([[29.68,5],[37.21,5],[36.57,21],[22.23,21],[27.78,17.04],[21.29,12.73]],2,23,38,5,21);
  // Keep the open passage in the distance model, including the
  // positions and ground heights of the nine arcade supports.
  const pier=(u,v)=>{
    const [x,z]=at([u,v]),a=grade([x,z])-.4,ring=rect(u-.8,u+.8,v-.8,v+.8);
    k.diagonal([x-.8,x+.8,z-.8,z+.8],a,low,steel,angle,0);
    for(const w of k.tier(ring,a,low,steel)){
      w.surface(0,w.length,a,low,0,white);
      w.surface(.44,w.length-.44,a+.19,low,.033,steel);
      w.surface(.58,.67,a+.59,low-.54,.043,k.uv('light'));
    }
  };
  for(const u of [-82,-72,-42,-31])for(const v of [-.68,18.41])pier(u,v);
  pier(31.9,11);
  // A separate garden entrance is reachable on foot under the outer lip.
  const left=-64,right=-50,back=14,front=21,centre=(left+right)/2;
  const shell=rect(left,right,back,front);
  const y=grade(at([centre,front+1.86]));
  const [cx,cz]=at([centre,(back+front)/2]);
  k.diagonal([cx-7,cx+7,cz-3.5,cz+3.5],y-.65,low,steel,angle,0);
  const [,,face]=k.tier(shell,y-.65,low,steel);
  for(const w of k.sides(shell)){
    w.surface(0,w.length,y-.65,low,0,steel);
    w.surface(.44,w.length-.44,y+.48,low-.48,.036,k.uv('lobby',0,.68));
  }
  const a=at([right-.83,front+.093]),b=at([left+.83,front+.093]);
  const doorway=k.entry(a,b,y,low,'정원');
  for(const part of doorway)k.volume(part.pts,part.low,part.h,1);
  face.surface(.33,face.length-.33,low-.24,low,.259,panel);
  const stop=at([centre,9.6]);
  const pad=rect(centre-4,centre+4,6.2,13);
  k.roof(pad,h+.053,0x95a699);
  k.volume(pad,h,h+.053,1);

  // Pale paths cross between the trees. Keep the blue play surface clear
  // of the raised beds and the landing at the centre.
  const pave=(l,r,n,b,tint)=>k.roof(rect(l,r,n,b),h+.026,tint);
  for(const u of [-76.4,-47.4])pave(u,u+9.7,5.19,13.89,0x4b6a80);
  for(const u of [-62,-53.8]){
    pave(u,u+1.8,-2.51,6.06,0xd3c9b6);
    pave(u,u+1.8,13.15,20.57,0xd3c9b6);
  }
  pave(-60.2,-53.8,-2.51,1.11,0xd3c9b6);
  pave(-60.2,-53.8,17.09,20.57,0xd3c9b6);
  for(const u of [-72.2,-43.2]){
    k.roof(k.circle(...at([u,9.6]),2.24,16),h+.048,0x9eaeab);
    k.roof(k.circle(...at([u,9.6]),2,16),h+.065,0x516e87);
  }
  // Two rows of planters leave the middle clear for walking.
  for(const u of [-80,-70,-44,-34])for(const v of [1,18]){
    const bed=rect(u-3.75,u+3.75,v-1.51,v+1.51);
    for(const side of k.tier(bed,h,h+.46,0x446043))side.surface(0,side.length,h,h+.46,0,panel);
    for(let i=-2;i<=2;i++){
      const [x,z]=at([u+1.37*i,v]);
      const bush=k.circle(x,z,1.02,7);
      for(const [j,p]of bush.entries()){
        const q=bush[(j+1)%7];
        k.face([[p[0],h+.41,p[1]],[x,h+(i%2?1.56:1.98),z],[q[0],h+.41,q[1]]],
          i%2?0x507241:0x6f8952);
      }
    }
  }
  k.nameplate(wings[5],42.42,low+7.1,.59,1.95,'정원');
  return [[...landing,43],[...stop,7,+(h+.053).toFixed(3)]];
}
