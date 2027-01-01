// One original 256px sheet. Daylight reflections and the light behind
// each pane share a frame, so a dark room keeps its glass during the day.
import sharp from 'sharp';

const W=256, H=256;
const mul=(rgb,s)=>rgb.map(v=>Math.min(255,Math.max(0,Math.round(v*s))));
const {abs,cos,exp,floor,hypot,max,min,sin}=Math;
const bell=t=>exp(-t*t);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*min(1,max(0,t)));
const dark=[3,5,9],lintel=[36,38,45],warm=[255,165,36],silk=[255,196,94];
const glass=[54,75,93],stone=[206,193,180],shade=[24,18,14];

export async function hotelWindows(){
  const pixels=Buffer.alloc(W*H*3);
  const rects={};
  function rect(name,left,top,w,h,paint){
    if(name in rects || left+w>W/2 || top+h>H) throw Error('Aloft atlas '+name);
    const a=w-4,b=h-4;
    rects[name]=[left+2,top+2,a,b];
    for(let i=-2;i<a+2;i++)for(let j=-2;j<b+2;j++){
      const x=Math.max(0,Math.min(i,a-1)),y=Math.max(0,Math.min(j,b-1));
      const [day,night]=paint(x,y,(x+.5)/a,(y+.5)/b);
      const off=3*((top+j+2)*W+left+i+2);
      pixels.set(day,off); pixels.set(night,off+3*W/2);
    }
  }
  // Folded curtains, a bedside light and a second line of glazing behind
  // the narrow casement. The original room occupancy is kept at each bay.
  for(let i=0;i<16;i++) rect('pane'+i,i%4*32,floor(i/4)*32,32,32,(x,y,u,v)=>{
    const post=i%2===0 ? 6 : 21;
    const lit=i<5,dim=i===5 || i===6;
    const right=post<10;
    const primary=(x>post)===right;
    if(x===0 || x===27 || y===27 || y===0 || x===post || (!primary && y===7))
      return [lintel,dark];
    const curtain=x<i%4+1 || x>25-i%3;
    const fold=.85+.14*cos(2.9*x+.22*sin(v*3));
    const line=.32+.082*(i%4)+.14*u+(x>17?.14:0);
    const sky=v<line,grid=(x+i)%7===1 || (y+floor(2*u))%6===0;
    const reflection=mul(glass,(.90+.055*(i%5))*(sky?1.28:grid?.94:.7));
    const day=curtain?mul([116,126,134],fold):reflection;
    if(!lit && !dim)return [day,sky?[8,13,21]:grid?[10,13,17]:[4,5,9]];
    const lamp=i%3===0?silk:warm;
    const dx=x-(right?20:7),dy=y-(i===2?11:16);
    const light=bell(dx/7)*bell(dy/7);
    const wall=primary?.81+.12*cos(v*2.6+u*4.4+i):.29+.14*sin(i*2);
    const glow=y===2 && primary?1.17:y>22?wall*.42:wall;
    const room=curtain?(.34+.15*(i%2))*fold:glow;
    const screen=abs(dx)<3 && abs(dy)<2.3;
    const stem=dx===0 && dy>2 && dy<6;
    const colour=screen?[255,242,182]:stem?[61,42,25]:mix(mul(lamp,room),silk,light*.62);
    return [day,mul(colour,dim?.31:1)];
  });
  // The lower rooms have a deeper ceiling with recessed spots. At the crown
  // the warm light is mostly reflected in dark glass above a bright sill.
  for(let i=0;i<4;i++) rect('hall'+i,32*i,128,32,48,(x,y,u,v)=>{
    if(x===0 || x===27 || x===13 || y===8 || y===39)return [lintel,dark];
    const c=abs(u-.5),lamp=i===2?warm:silk;
    const grid=(x+i)%6===0 || (y+floor(u*4))%7===0;
    const reflection=mul([76,97,117],(1.21-.42*v)*(v>.56-.16*u && !grid?.69:1));
    const ceiling=7.5-6*c;
    const band=y+(i===1?4:-5.5)*u;
    const stripe=bell((band-31)/1.8)+.53*bell((band-26)/.93);
    const rail=grid?.24:1;
    if(i===3 || i===1){
      const lamp=i===1?[113,143,175]:[161,119,76];
      const glint=y<ceiling && i===1 && x>15 && x<24?.34:0;
      const gain=glint+stripe*rail*(.18+.12*cos(x*2.4))+.072+.025*sin(x*.71);
      return [reflection,mul(lamp,gain)];
    }
    if(y<ceiling)return [reflection,y===2 && x%6<2?silk:mul(lamp,.32)];
    const beam=i===0?.91:.4;
    if(y<ceiling+1)return [lintel,mul(silk,beam)];
    const curtain=x<7 || x>23;
    const shade=i===2 && y>11 && y<29 && y%4===0;
    const pool=bell((v-.54)*5)*bell((u-.31)*6);
    const lampShade=i===0 && y>18 && y<=22 && x>7 && x<=11;
    const wall=i===0?.64-.38*v+.36*pool:.24+.28*bell((v-.28)*5);
    const gain=curtain?.17+.06*sin(4*x):shade?.12:wall;
    return [reflection,lampShade?[255,229,159]:mul(lamp,gain+.09*stripe*rail)];
  });

  // The same thin under-glow continues along the entire parapet, also
  // behind the raised letters. The cool halo fades to zero at the ends.
  function parapet(u,v,lit){
    const rim=exp(-13*v);
    const edges=min(1,7*min(u,1-u),9*min(v,1-v));
    const glow=lit?edges*bell((u-.54)*3)*bell((v-.52)*3.3):0;
    return [mul(stone,.976),mul([24+153*rim+32*glow,
      18+82*rim+63*glow,14+15*rim+135*glow],1)];
  }
  // Soft amber falloff on adjoining stone. Use one profile through the
  // whole first row, including both jambs and the stone below the glass.
  for(let i=0;i<4;i++)rect('graze'+i,32*i,176,32,56,(x,y,u,v)=>{
    const a=floor(3*u),b=floor(13*v);
    const seam=(i===2 && (x===9 || x===18)) || y%4===0;
    const tile=(seam?.935:1)*(.98+.03*cos(5*a+3*b)+.013*sin(x+y));
    const day=mul(stone,tile);
    if(i===2)return [day,mul(shade,tile)];
    if(i===3){
      const s=bell((u-.5)*(3.8-1.8*v));
      const wash=(.11+.84*s)*(.23+.72*v*v);
      return [day,mul([246,171,87],wash)];
    }
    if(i===1)return parapet(u,v,false);
    const d=(1-v)*3.87;
    const direct=exp(-1.12*d),ambient=exp(-.54*d);
    const fade=min(1,3*v);
    const k=tile*(.96+.04*sin(Math.PI*u))*fade*fade*(3-2*fade);
    return [day,mul([24+k*(195*ambient+98*direct),
      18+k*(95*ambient+119*direct),12+k*(16*direct+6*ambient)],1)];
  });
  rect('rim',0,232,16,24,(x,y,u,v)=>{
    const light=bell((v-.37)*4.5);
    return [[208,177,117],mul([245+10*light,157+61*light,19+49*light],1)];
  });
  rect('lip',16,232,16,24,()=>[[196,163,107],[254,167,28]]);
  rect('cove',32,232,16,24,()=>[[221,201,163],[255,198,124]]);
  rect('letters',48,232,16,24,()=>[[246,244,236],[225,240,255]]);
  rect('halo',64,232,32,24,(x,y,u,v)=>parapet(u,v,true));
  rect('under',96,232,16,24,(x,y,u,v)=>{
    const d=hypot((u-.5)*2,v-.52);
    const beam=.15+.71*bell(d/.46);
    return [mul([137,116,88],.64+.47*beam),mul([244,171,92],beam)];
  });
  rect('soffit',112,232,16,24,()=>[[207,186,154],[254,228,168]]);
  const image=await sharp(pixels,{raw:{width:W,height:H,channels:3}})
    .png({palette:true,colours:192,dither:0,compressionLevel:9}).toBuffer();
  const coords=(name,l=0,r=1,b=1,t=0)=>{
    const [x,y,w,h]=rects[name];
    return [[l,b],[l,t],[r,t],[r,b]].map(([u,v])=>[(x+u*w)/W,(y+v*h)/H]);
  };
  return {image,coords};
}
