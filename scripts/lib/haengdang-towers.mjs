import {towerLobby} from './tower-lobby.mjs';
import {forestGlass} from './haengdang-glass.mjs';
import {apartments} from './haengdang-homes.mjs';
import {mall} from './haengdang-arcade.mjs';

// Split the small stone apron at changes in grade, including the
// diagonal of each 10 m DEM cell. The slope can change inside a leaf.
function apron(site,kit,wall,half){
  const {x,z,ry,ground}=site,c=Math.cos(ry),s=Math.sin(ry),base=ground(x,z);
  const start=.296,end=3.34;
  const local=([u,v])=>wall.p(wall.length/2+u,0,v);
  const world=p=>{
    const [u,,v]=local(p);
    return [x+c*u+s*v,z+c*v-s*u];
  };
  const top=(p,h=.013)=>{
    const q=local(p);
    q[1]=ground(...world(p))-base+h;
    return q;
  };
  const uv=([u,v])=>kit.uv('paving',.5+.5*u/half,1,(v-start)/(end-start))[0];
  const boundary=kit.rect(-half,half,start,end);
  let pieces=[boundary];
  for(const axis of [([x])=>x,([,z])=>z,([x,z])=>x+z]){
    const values=boundary.map(p=>axis(world(p)));
    for(let t=Math.ceil(Math.min(...values)/10)*10;t<Math.max(...values);t+=10){
      pieces=pieces.flatMap(poly=>{
        const cut=[[],[]];
        const d=poly.map(p=>axis(world(p))-t).map(v=>Math.abs(v)<1e-7?0:v);
        for(let i=0;i<poly.length;i++){
          const p=poly[i],j=(i+1)%poly.length;
          if(d[i]<=0)cut[0].push(p);
          if(d[i]>=0)cut[1].push(p);
          if(d[i]*d[j]>=0)continue;
          const crossing=p.map((a,k)=>a+(poly[j][k]-a)*d[i]/(d[i]-d[j]));
          for(const side of cut)side.push(crossing);
        }
        return cut.filter(p=>p.length>=3);
      });
    }
  }
  for(const poly of pieces){
    for(let j=1;j<poly.length-1;j++){
      const tri=[poly[0],poly[j],poly[j+1]];
      kit.face(tri.map(p=>top(p)),tri.map(uv));
    }
    for(let j=0;j<poly.length;j++){
      const a=poly[j],b=poly[(j+1)%poly.length];
      if(a[1]===end&&b[1]===end||a[0]===b[0]&&Math.abs(a[0])===half)
        kit.face([top(a),top(a,-.024),top(b,-.024),top(b)],0x696963);
    }
  }
}

// Both lobbies face the eastern walk. Pale returns lead to the
// apartments. The terrace lift has a wider shop window and an open
// metal grille under the projecting canopy. Dimensions are estimates.
function portal(site,terrace){
  function surround({kit,wall,R,l,r,base,soffit:y,top,trim,stone,metal}){
    apron(site,kit,wall,terrace?3.74:3.08);
    const {surface,extrusion:rib,cap,p}=wall;
    for(const j of [-1,1]){
      const x=R+j*(terrace?4.9:3.83);
      if(terrace){
        rib(x-.39,x+.39,base,top-.51,.39,.64,trim);
        for(const d of [-.215,0,.215])
          surface(x+d-.046,x+d+.046,y-2.04,y-.41,.663,kit.uv('liner'));
      }else{
        // A chamfered return measures 1.12 m across the stone.
        rib(x-.56,x+.56,base,top-.46,.34,.61,stone);
        for(const d of [-1,1]){
          const a=x-d*.56,b=x-d*.36;
          const bevel=[p(a,base,.61),p(a,top-.46,.61),p(b,top-.46,.78),p(b,base,.78)];
          kit.face(d===1?bevel:bevel.reverse(),metal);
        }
        surface(x-.36,x+.36,base,top-.46,.78,kit.uv('panels',0,.5,.18,0));
        rib(x-.124,x+.124,y-2.29,y-.83,.756,.821,trim);
        surface(x-.065,x+.065,y-2.15,y-.95,.843,kit.uv('light'));
      }
    }
    const width=r-l,n=terrace?6:4;
    for(let i=0;i<n;i++){
      const a=l+i*width/n,b=a+width/n;
      surface(a,b,y+.41,top-.54,.322,kit.uv('shops',(i+1)/20,(i+2)/20,.5,0));
      rib(a-.047,a+.047,y+.34,top-.46,.23,.391,metal);
    }
    if(terrace){
      for(const d of [.12,.24])
        rib(l-.11,r+.11,y+d,y+d+.039,3.6,3.72,stone);
    }else{
      rib(l-.16,r+.16,y+.22,y+.39,3.5,3.72,stone);
      for(const d of [1.14,2.29])
        cap(l+.18,r-.18,y+.044,d+.031,d-.031,kit.uv('light'));
    }
  }
  return {stone:terrace?0xaebfc4:0xe0dcd1,trim:terrace?0x324755:0x63554a,
    metal:terrace?0x869799:0xba9c79,span:terrace?4.22:3.46,blade:terrace,surround};
}

export async function forestTower(site){
  const k=towerLobby(site,site.base,forestGlass(site),portal(site,false));
  k.entrance(site.door,site.sign);
  k.entrance(15,'4F',undefined,portal(site,true));
  const {deck,stop}=mall(k);
  apartments(k,deck);
  return k.finish([site.landing,stop]);
}
