// Plan sections through the bowed elevation. South is the curved
// Eulji-ro face. The back inclines inwards only at the top of the core.
import { noise } from './sk-t-glass.mjs';
import { soffit } from './yeouido-facades.mjs';

const steel=0x738593,bright=0xbfced8,shadow=0x2d4058;
export const lobby=21.26,deck=141.9;
const level=i=>lobby+i*(deck-lobby)/29;
const left=-28.31,right=38.09;
const sections=[
  // Office row, north and south faces in metres. Knots align with the
  // vision panels so that the same UV boundaries follow each bend.
  [0,-20.84,17.91],[7,-20.84,17.75],[11,-20.84,16.81],
  [15,-20.84,14.95],[18,-20.84,14.06],[20,-20.84,14.21],
  [23,-16.77,14.93],[26,-12.69,16.28],[29,-8.62,17.97],
];

export function skWall(kit){
  const {face,sides,rect,uv,volume,proxy}=kit;
  const plans=sections.map(([,a,b])=>rect(left,right,a,b));
  soffit(kit,plans[0],lobby,shadow);
  for(let n=0;n<sections.length-1;n++){
    const [lo,a,b]=sections[n],[hi,A,B]=sections[n+1];
    const y=level(lo),Y=level(hi),upper=sides(plans[n+1]);
    // Subdivide the inclined face for suit contacts. Keep these volumes
    // inside the skin to avoid an invisible shelf outside a leaning wall.
    const steps=Math.ceil(Math.max(1,Math.abs(a-A)/.56,Math.abs(b-B)/.56));
    for(let i=0;i<steps;i++){
      const r=i/steps,R=(i+1)/steps;
      const z=a+(A-a)*R,Z=b+(B-b)*(b>B?R:r);
      volume(rect(left,right,z,Z),y+(Y-y)*r,y+(Y-y)*R);
    }
    for(const [k,lower] of sides(plans[n]).entries()){
      const top=upper[k],count=k%2?24:44;
      const point=(j,t,d=0)=>{
        // The lower wall catches light on alternating tilted pieces.
        // Keep common vertices on both sides of the bay and at corners.
        const at=(w,h,m)=>{
          const v=noise(j+113*k,Math.min(4,m))-.5;
          const relief=(j===0 || j===count || !m || m===sections.length-1)?0:v*(m<3?.43:.105);
          return w.p(j/count*w.length,h,d+relief);
        };
        const p=at(lower,y,n),q=at(top,Y,n+1);
        return p.map((v,i)=>v+(q[i]-v)*t);
      };
      for(let j=0;j<count;j++){
        const first=1-lo/29,last=1-hi/29;
        const from=(j+(k===3?20:0))/44;
        const l=point(j,0),u=point(j,1),v=point(j+1,1),r=point(j+1,0);
        const core=k===1?18:k===3?4:-3;
        const stairs=j===core || j===core+1;
        const glass=end=>stairs?uv('stairs',(j-core)/2,(j-core+1)/2,first,end)
          :uv('office',from,from+1/44,first,end);
        face([l,u,v,r],glass(last));
        // Thin vertical metal flashings. Variable lengths break the
        // course at different floors as in the photographs.
        const k0=noise(j+73*k,lo+311);
        const fin=k0>.39 || j===0 || hi===29;
        if(fin){
          const start=k0<.62 && j!==0 && lo!==0?1/(hi-lo):0;
          const end=k0>.87 && j!==0 && hi!==29?1-1/(hi-lo):1;
          const d=j===0?.153:.091;
          face([point(j,start,d),point(j,end,d),point(j+.082,end,d),point(j+.082,start,d)],k0>.81?steel:bright);
        }
        if(stairs || j===0 || j===count-1 || k0<.762)continue;
        // A subset of the ventilating lights pivot out, exposing a
        // shaded underside. The glass reuses exactly its own atlas texels.
        const t=1/(hi-lo),p=point(j+1,0,.25),q=point(j,0,.25);
        face([q,point(j,t,.05),point(j+1,t,.05),p],glass(first-1/29));
        face([l,q,p,r],shadow);
        face([l,point(j,t,.05),q],steel);
        face([p,point(j+1,t,.05),r],steel);
      }
    }
  }
  kit.roof(plans.at(-1),deck,0x77878e);
  // Four sections preserve the silhouette when the near mesh unloads.
  for(const [i,j] of [[0,2],[2,5],[5,7],[7,8]]){
    const [lo,a,b]=sections[i],[hi,A,B]=sections[j];
    proxy([left,right,(a+A)/2,(b+B)/2,+level(lo).toFixed(3),+level(hi).toFixed(3),0x517caa],-14);
  }
}
