// Three kinds of glazing on the same atlas. Home windows have
// deep stone reveals. The taller green lights repeat along the end
// galleries and the darker office grid below the north wings.
const {round,min,max,floor}=Math;
const tint=(c,n)=>c.map(v=>min(255,max(0,round(v*n))));
const blend=(a,b,k)=>a.map((v,i)=>round(v+(b[i]-v)*k));
const graphite=[2,4,7],frame=[52,77,75],shadow=[103,91,78];

function noise(x,y){
  let a=Math.imul(x+439,0x2c1b3c6d)^Math.imul(y+107,0x297a2d39);
  a=Math.imul(a^(a>>>15),0x35a2d97b);
  return ((a^(a>>>13))>>>0)/4294967296;
}

export function galleryGlass(wing){
  const offset=wing.charCodeAt(0)*7;
  return cell=>cell('bays',0,0,388,404,(u,v,i,j)=>{
    const col=floor(i/16),row=floor(j/20),x=i%16,y=j%20;
    const gallery=col>=12 && col<18,office=col>=18;
    const random=noise(col+offset,row),pair=noise(floor(col/3),row+offset);
    const stone=tint(office?[158,151,137]:[224,206,187],.97+.028*random+.012*pair);
    const lined=gallery||office;
    const a=gallery?0:office?1:2,b=gallery?1:office?2:4,h=gallery?16:office?16:14;
    if(x<a || x>=16-a || y<b || y>h){
      if(gallery)return [y<19?tint(frame,.95):shadow,graphite];
      const seam=x===0 || y===19;
      return [tint(stone,seam?.78:y===h+1?.91:1),graphite];
    }
    if(y===b||x===a)return [tint(frame,.53),graphite];
    if(x===15-a||y===h)return [tint(lined?frame:stone,.68),graphite];
    const sky=gallery?[129,188,176]:office?[115,159,165]:[126,160,176];
    const deep=gallery?[14,52,51]:[26,42,54];
    const sun=.29+.24*random+.16*(1-v)+(x<8?.065:-.031);
    let day=blend(deep,sky,sun);
    const lit=pair>(office?.64:.54) && random>.18;
    let night=lit?tint(pair>.76?[252,188,118]:[179,208,222],.56+random*.44):[3,6,9];
    if(y<b+2+floor(7*random**3)){
      day=blend(day,stone,.28);
      night=tint(night,.34);
    }
    if(x===8||gallery&&(x===4||x===12||y===12))return [lined?frame:shadow,graphite];
    if(y===b+2&&x>4&&x<10)night=tint(night,1.6);
    if(x>9&&random<.66)night=tint(night,.42);
    if(gallery&&y>12)return [tint(day,.81),tint(night,.18)];
    return [day,night];
  });
}

// UV rectangles cover whole bays and floors. Split seams at the actual
// floor slab so a change of light never straddles two apartments.
export function windows(kit,w,left,right,low,high,rows,seed,kind,depth){
  const width=right-left;
  if(width<.25)return;
  const span=kind===0?12:6;
  const bays=max(1,round(width/(kind===1?2.03:kind===2?2.27:2.78)));
  const dx=width/bays,dy=(high-low)/rows;
  for(let i=0;i<bays;i+=span){
    const n=min(span,bays-i);
    for(let j=0;j<rows;){
      const r=(seed+j)%20,m=min(rows-j,20-r);
      const col=([0,12,18][kind])+(seed+i+floor((j+seed)/20)*3)%(span-n+1);
      const tile=kit.uv('bays',col/24,(col+n)/24,(r+m)/20,r/20);
      w.surface(left+i*dx,left+(i+n)*dx,high-(j+m)*dy,high-j*dy,depth,tile);
      j+=m;
    }
  }
}
