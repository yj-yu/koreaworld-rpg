// Original offline atlas. The same wood, curtains and glazing are resolved in
// reflected daylight (left) and with some interior lights switched on (right).
import sharp from 'sharp';
import { displayAtlas } from './myeong-retail.mjs';

const {sin,cos,exp,min,max,abs,round,floor}=Math;
const glow=x=>exp(-x*x);
const rgb=(...p)=>p.map(n=>min(255,max(0,round(n))));
const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const svg=(w,h,e)=>sharp(Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="'+(w*4)+'" height="'+(h*4)+'" viewBox="0 0 '+w+' '+h+'">'+e+'</svg>'
)).resize(w,h).ensureAlpha().raw().toBuffer();

// Two lines of plain type on the north end of the roof screen, not a
// separate billboard. Only the letters visible in the elevated street view.
async function hotelType(){
  const letter={
    S:'M7 2 C7 -1 0 -1 0 2 Q0 4 3 4.6 Q7 5 7 7.5 C7 11 0 11 0 7.6',
    T:'M0 0H7 M3.5 0V10', A:'M0 10L3.4 0H3.6L7 10 M1.3 6H5.7',
    N:'M0 10V0L7 10V0',F:'M0 10V0H7 M0 5H5',
    O:'M3.5 0 Q7 0 7 5T3.5 10 Q0 10 0 5T3.5 0Z',
    R:'M0 10V0H4C8 0 8 5 4 5H0 M3 5L7 10',
    D:'M0 10V0H3 Q7 0 7 5T3 10Z',H:'M0 0V10 M7 0V10 M0 5H7',
    E:'M7 0H0V10H7M0 5H6',L:'M0 0V10H7',M:'M0 10V0L3.5 6L7 0V10',
    Y:'M0 0L3.5 5L7 0 M3.5 5V10',
    G:'M7 3 Q7 0 3.5 0Q0 0 0 5T3.5 10 Q7 10 7 6H4',
  };
  function line(text,x,y,k){
    return [...text].map((c,i)=>!letter[c]?'':'<path transform="translate('+(x+i*11*k)+' '+y+') scale('+k+')" d="'+letter[c]+'"/>').join('');
  }
  const type=await svg(156,32,'<g fill="none" stroke="white" stroke-width="1.85" stroke-linejoin="round">'+
    line('STANFORD HOTEL',4,5,.99)+line('MYEONGDONG',91,20,.55)+'</g>');
  const mask=Buffer.from(type.filter((_,i)=>i%4===3));
  const soft=await sharp(mask,{raw:{width:156,height:32,channels:1}}).blur(1.6).greyscale().raw().toBuffer();
  return (x,y)=>[mask[x+y*156]/255,soft[x+y*156]/255];
}

// The original sculptures are not reproduced. The model uses the pale
// background wall, slender branches and timber soffit visible in the courts.
async function branches(){
  let paths='';
  function fork(x,y,n,a,k){
    const X=x+n*sin(a),Y=y-n*cos(a),d=.17+.21*k;
    paths+='<path stroke-width="'+d+'" d="M'+x+' '+y+' L'+X+' '+Y+'"/>';
    if(k>0){
      fork(X,Y,n*.71,a+.28+.13*sin(y),k-1);
      fork(X,Y,n*.78,a-.32+.17*cos(x),k-1);
    }
  }
  fork(20,64,22,.09,5);
  fork(23,56,14,-.45,4);
  fork(35,64,17,-.06,4);
  return svg(44,60,'<g stroke="#433326">'+paths+'</g>');
}

export async function centerpointWindows(){
  const {cell,uv,png}=displayAtlas(256,256);
  const [glyph,tree]=await Promise.all([hotelType(),branches()]);
  const louvre=(u,v)=>{
    const slit=(.92+.09*cos(u*107))*(.78+.12*cos(v*43))*(.79+.19*v);
    return [rgb(62*slit,77*slit,91*slit),rgb(22*slit,26*slit,37*slit)];
  };
  cell('hotel',0,0,160,36,(u,v,x,y)=>{
    const [ink,light]=glyph(x,y),[d,n]=louvre(u,v);
    const white=[246,244,230];
    return [rgb(...blend(d,white,ink)),rgb(...blend(n.map((c,i)=>c+light*(177+i*29)),[252,249,255],ink))];
  });
  cell('vent',160,0,32,36,(u,v)=>louvre(u,v));
  cell('stone',192,0,32,36,(u,v)=>{
    const a=.88+.10*sin(u*2.8)-.14*(u<.05||u>.96)-.05*(v<.016);
    return [rgb(185*a,183*a,177*a),rgb(67*a,68*a,77*a)];
  });
  cell('soffit',224,0,32,36,(u,v,x)=>{
    const b=glow((u-.52)*16)*glow((v-.45)*18),l=.95+.09*cos(x*2.9);
    return [rgb(182*l+98*b,133*l+132*b,83*l+165*b),rgb(147*l+163*b,84*l+181*b,43*l+185*b)];
  });

  // A deep, warm sales floor behind the clear outer glazing. Thin ceiling
  // lines recede toward the mezzanine. No logo or advertising graphics.
  cell('gallery',0,36,160,64,(u,v,x,y)=>{
    const a=abs(u-.5),side=a>.32+.25*v;
    const ceiling=v<.196+a*.28;
    const band=v>.715 && v<.793;
    const light=(ceiling && abs(sin(211*u/(1.57-v)))>.976 && y%4===1) ||
      (!ceiling && v<.316 && (x%9===4 && y%3===1));
    const deck=v>.636+.14*a,table=deck && v<.723 && x%39>5;
    const shelf=side && !deck && !ceiling;
    const shadow=1-.23*glow(v*12)-.27*glow((1-a*2)*22);
    let base=ceiling?[174,131,87]:band?[245,234,201]:table?[208,156,96]:
      shelf?[184,145,108]:deck?[209,188,159]:[224,213,194];
    if(ceiling){
      const seam=sin(103*(u-.5)/(1.5-v));
      base=seam<-.7?[119,76,44]:[169,117,68];
    }
    if(shelf && (y%4===1 || x%7===2))base=[136,105,84];
    if(!side && v>.37 && v<.637){
      const end=abs(u-.47);
      const c=213-164*glow((end-.261)*91)-12*glow((end-.28)*19);
      base=[c+9,c-12,c-44];
      if(end>.065 && end<.246 && v<.573){
        const i=floor(38*u)%4;
        base=y%4===2 || x%5===2?[232,205,170]:
          [[109,144,132],[178,159,137],[159,130,117],[137,153,173]][i];
      }
    }
    if(table && y<=41 && x%11<6)base=[64,66,67];
    if(v>.798 && v<.85)base=[253,239,212];
    if(y===40)base=[166,125,79];
    if(v>.84)base=[136,109,88];
    if(light)base=[255,247,223];
    const sky=.18+.27*a+.05*cos(24*u),blue=[105,143,169];
    const glare=.09*glow((v-.54-.3*a)*18);
    return [rgb(...blend(base,blue,sky+glare).map(c=>c*shadow)),
      rgb(...base.map(c=>c*shadow*(ceiling?.84:.91)+glare*80))];
  });

  for(let k=0;k<2;k++)cell('court'+k,160+48*k,36,48,64,(u,v,x,y)=>{
    const t=k?1-u:u,ceiling=v<.195+.24*t;
    const tx=k?43-x:x,ty=k?y:floor(y*.88)+6;
    const branch=tree[(ty*44+tx)*4+3]/255;
    const back=.78+.24*glow((t-.4)*2)-.18*v;
    const lamp=ceiling && ((x+y)%13===0 && y%4===1);
    const side=t>.79-.2*v && !ceiling;
    const q=ceiling?(lamp?[255,247,227]:[150,102,59]):side?[75,93,105]:[223,217,199];
    const c=blend(q.map(c=>c*back),[47,39,36],branch);
    return [rgb(...blend(c,[117,139,164],.15)),rgb(...c.map((n,i)=>n*(.99-i*.09)))];
  });

  // Light is grouped by room, not independently randomised per pane.
  for(let k=0;k<16;k++)cell('room'+k,32*(k%8),100+32*floor(k/8),32,32,(u,v,x,y)=>{
    const sun=k%4===3,curtain=abs(u-.43-.16*sin(k*11))>[.26,.20,.41,.33,.07][k%5];
    const soft=curtain?.85+.13*cos(49*u)+.11*cos(82*u):.49;
    const edge=x===0 || x===27 || x===13 || y===0 || y>=26;
    const wall=curtain?soft:.28+.26*(1-v);
    const post=abs(u-.21)<.04 && v>.5;
    const lamp=glow((u-.29)*8)*glow((v-.52)*6);
    const city=sun?.62*glow((u+.13*v-.71)*5):.12*glow((u+v*.27-.62)*3);
    const d=.43+.33*soft+.1*(1-v)+city+.17*sin(7*k);
    if(edge)return [[66,75,83],[15,19,27]];
    const day=rgb(107*d+city*72,143*d+city*39,173*d+city*14);
    if(k<7){
      const g=.57+.16*cos(k*7)+city*.83+.17*wall;
      return [day,rgb(34*g,54*g,87*g)];
    }
    const cool=k===7 || k===9 || k===14;
    const shade=(v>.776 ? .43 : 1)*(post?.47:1)*(1-.22*glow(v*9));
    const light=k%4===3 ? .74*lamp : k%3===0 ? .75*glow((v-.18)*18) : .25*lamp;
    const a=(wall*.79+light)*shade;
    const color=cool?[155,190,222]:[244,185,119];
    const white=lamp>.67 && !cool && k%4===3;
    return [day,white?[252,233,181]:rgb(...color.map((c,i)=>c*a+6+i*6))];
  });

  // Through the taller dining windows a row of ceiling lamps washes a
  // rear wall. A dark railing and the corner bay soften the floor seam.
  for(let k=0;k<4;k++)cell('salon'+k,64*k,164,64,32,(u,v,x,y)=>{
    const post=x%12===0,tone=.73+.21*cos(7*u+k),hot=k<2;
    const lamp=glow((v-.23)*13)*(.5+.48*cos(31*u));
    const light=.21+.67*tone-.17*v+.33*lamp;
    const dark=v>.72 || post || v<.125 || k===3&&u<.4;
    if(dark)return [[61,73,82],[16,22,35]];
    return [rgb(124*tone+lamp*28,155*tone,176*tone),hot?
      rgb(225*light,174*light+32*lamp,107*light+49*lamp):
      rgb(99*light,121*light,158*light)];
  });

  // Opal panels are a single light wall across several floors. Windows
  // are visible only in the outside bays. The centre glows from within.
  for(let k=0;k<3;k++)cell('veil'+k,64*k,196,64,60,(u,v,x,y)=>{
    const t=(k+u)/3,a=abs(t-.49);
    const frame=(y%11===0?.76:1)*(x%12===0?.85:1);
    const g=(.76+.08*sin(5.25*t)+.22*glow((v-.42)*3.1)-.23*a)*frame;
    const d=(.81+.12*v+.09*cos(20*u)+.08*k)*frame;
    return [rgb(178*d,192*d,203*d),rgb(178*g,173*g,161*g)];
  });
  for(let k=0;k<2;k++)cell('office'+k,192+32*k,196,32,60,(u,v,x,y)=>{
    const l=glow((v-.19-.07*u)*20),edge=x%9===0||y<2||y>54;
    const a=.44+.24*glow((u-.74)*3.5)+l*.32;
    if(edge)return [[62,74,86],[12,16,24]];
    return [rgb(111*a,138*a,162*a),k?rgb(159*a,140*a,118*a):rgb(68*a,89*a,112*a)];
  });
  return {uv,png};
}
