// Two channels of the same procedural elevation. Lit groups follow
// apartment bays. The terracotta base and the penthouses use other bays.
const {max,min,floor,round,sin,imul,exp}=Math;
const black=[0,0,0],seal=[48,69,71],sand=[218,203,175],rust=[159,99,78];
const scale=(a,k)=>a.map(n=>max(0,min(255,round(n*k))));
const blend=(a,b,t)=>a.map((n,i)=>round(n+(b[i]-n)*t));
const shine=x=>exp(-x*x);
function sample(x,y){
  let s=imul(87123+x,19349663)^imul(y+3141,73856093);
  s=imul(s^(s>>>15),2246822519);
  return ((s^(s>>>16))>>>0)/4294967296;
}

export function trapalaceGlass(block){
  const seed=block.charCodeAt(0)*17;
  return cell=>{
    function panels(u,v,i,j,width,height,type){
      const col=floor(i/width),row=floor(j/height);
      const x=i%width,y=j%height;
      const panel=sample(col+seed,row),room=sample(floor((col+row%2)/3),row+seed);
      const shop=type==='shop',apartment=type==='home';
      const glint=shine((u-.67)*5)+.38*shine((u-.18)*23);
      const slope=.72+.09*sin(u*24)+.11*shine((u-.46)*18);
      const wash=.12+.17*panel+.21*(1-v)+.25*glint+(v>slope?-.1:.06);
      const glass=blend([12,43,56],shop?[95,122,128]:[115,174,183],wash);
      // Each top-floor window is almost floor to ceiling. Apartments
      // carry pale lintels. The low arcade has heavy stone aprons.
      if(shop||apartment){
        const stone=shop?rust:sand;
        const size=shop?4:2;
        const sill=shop?14:19;
        if(y<size||y>=sill||x<(shop?3:1)||x>width-(shop?4:2)){
          const k=(!y||!x)?.66:(x===width-1||y===sill)?1.09:.97;
          return [scale(stone,k*(.95+.1*panel)),black];
        }
        if(y===size||y===sill-1||x===(shop?3:1)||x===width-(shop?4:2))return [seal,black];
      }else if(!x||!y||y===height-1)return [seal,black];
      if(x===6||y===height-7||(!apartment&&x===width-5))return [scale(seal,1.22),black];
      const blind=apartment&&panel>.52&&y<5+floor(13*sample(row,col+51));
      let day=scale(glass,(x<6?.86:1)*(y>height-7?.78:1));
      if(blind)day=blend(day,[185,193,186],y%2?.4:.59);
      const lit=room>(shop?.53:.65)&&panel>.13;
      if(!lit)return [day,black];
      const warm=room>.73;
      let k=(.53+.43*sample(col+13,row+seed))*(blind?.38:.85);
      if(x>width*.59&&panel<.51)k*=.52;
      return [day,scale(warm?[255,207,139]:[205,223,231],k)];
    }
    cell('home',0,0,400,280,(u,v,i,j)=>panels(u,v,i,j,22,23,'home'));
    cell('shop',0,280,274,124,(u,v,i,j)=>panels(u,v,i,j,18,20,'shop'));
    cell('loft',274,280,140,124,(u,v,i,j)=>panels(u,v,i,j,17,20,'loft'));
    cell('beacon',400,0,22,22,()=>[[183,57,36],[250,54,17]]);
  };
}
