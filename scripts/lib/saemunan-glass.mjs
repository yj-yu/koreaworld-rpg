// The street elevations have distinct reflected colours and window grids.
// Columns run continuously from side to side. The smaller panel next to
// the curtain wall supplies recessed openings in the limestone facades.
const {min,max,floor,round,exp}=Math;
const tint=(a,k)=>a.map(x=>max(0,min(255,round(x*k))));
const blend=(a,b,t)=>a.map((k,i)=>round(k+(b[i]-k)*t));
const glow=(x,d)=>exp(-x*x/(d*d));
const dark=[2,5,7];
const glass={
  S:[[24,45,52],[137,176,182],[114,133,139]],
  H:[[19,35,49],[137,164,204],[196,194,183]],
  C:[[24,42,47],[125,171,173],[151,138,125]],
  O:[[26,56,58],[116,188,192],[197,175,156]],
};
function shuffle(i,j){
  let v=Math.imul(i+179,1616159)^Math.imul(j+394,2246822519);
  v=Math.imul(v^(v>>>15),3266489917);
  return ((v^(v>>>16))>>>0)/4294967296;
}

export function saemunanGlass(wing){
  const seed=wing.charCodeAt(0)*13;
  const [shadow,sky,stone]=glass[wing];
  return cell=>cell('office',0,0,412,404,(u,v,i,j)=>{
    const row=floor(j/16),col=floor(i/12),x=i%12,y=j%16;
    const t=shuffle(col+seed,row),g=shuffle(floor((col+row%2)/4),row+seed);
    const opening=col>=26;
    const band=wing==='O'&& !opening;
    const shade=tint(stone,.966+.043*g+.019*t);
    const a=opening?3:0,b=opening?3:band?4:1,h=opening?11:band?10:12;
    if(x<a || x>=12-a || y<b || y>h){
      if(opening||band)return [tint(shade,y===h+1?.74:y===15||x===0&&y===1?.86:1),dark];
      const panel=blend(shadow,sky,y===0?.63:y===14?.29:.19);
      return [tint(panel,.91+.095*t),dark];
    }
    const split=u+.009*(t-.5);
    const base=split<.22?.42:split<.35?.68:split<.53?.51:split<.78?.79:.38;
    const reflection=.21*glow(split-.38,.21)+.18*glow(split-.48,.021);
    let day=blend(shadow,sky,.36+reflection+.29*(1-v)+.13*t-(v>base?.25:0));
    const lit=g>.57&&t>.087;
    let night=lit?tint(g>.8?[248,197,137]:[176,206,222],.62+.3*t):[6,11,17];
    if(y<=b+floor(7*t**3)){
      day=blend(day,shade,t>.7?.36:.15);
      night=tint(night,.36);
    }
    if(y===b+2&&x>2&&x<10)night=tint(night,1.49);
    if(y>=h-2&&x>6&&t<.6)night=tint(night,.44);
    if(x===a||y===h)return [tint(day,.51),dark];
    if(x===11-a||y===b)return [blend(day,stone,.35),tint(night,.37)];
    if((wing==='S'||band)&&y===h-2)return [tint(day,.71),tint(night,.35)];
    return [day,night];
  });
}

export function grid(kit,w,l,r,y,Y,rows,bays,seed,depth,opening=false){
  const span=opening?8:26;
  const dx=(r-l)/bays,dy=(Y-y)/rows;
  for(let i=0;i<bays;i+=span){
    const n=min(span,bays-i);
    for(let j=0;j<rows;){
      const row=(seed+j)%25,m=min(rows-j,25-row);
      const col=(opening?26:0)+(i+seed+floor((j+seed)/25)*7)%(span-n+1);
      const tex=kit.uv('office',col/34,(col+n)/34,(row+m)/25,row/25);
      w.surface(l+i*dx,l+(i+n)*dx,Y-(j+m)*dy,Y-j*dy,depth,tex);
      j+=m;
    }
  }
}
