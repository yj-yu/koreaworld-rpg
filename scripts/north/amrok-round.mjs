import {iron,lacquer,primer,cream} from './amrok-metal.mjs';

const rose=0xc6826b,aqua=0x65a493,wood=0x6d5142;
function chair(k,p,paint){
  // A curved back and a short foot rail hang from each beam.
  const pt=(i,y)=>{
    const a=Math.PI*(i/8-.5);
    return p(6.793+.521*Math.sin(a),y,-.104-.263*Math.cos(a));
  };
  for(const d of [-1,1]){
    const x=6.793+.521*d;
    k.rod(p(x,.559,-.104),p(x,1.286,-.104),.019,paint);
    k.rod(p(x,1.271,-.104),p(6.793+.072*d,4.883,0),.015,iron);
    k.rod(p(x,.822,-.104),p(x,.821,.248),.022,paint);
    k.rod(p(x,.821,.248),p(x,.234,.433),.021,paint);
  }
  k.rod(p(6.272,.242,.433),p(7.314,.242,.433),.028,paint);
  for(let i=0;i<8;i++){
    k.face(pt(i,.846),pt(i+1,.846),pt(i+1,1.191),pt(i,1.191),i===5?primer:paint,.731);
    k.rod(pt(i,1.198),pt(i+1,1.198),.018,cream);
  }
  for(const t of [-1,0,1,2]){
    const a=t*.126-.121;
    k.face(p(6.279,.644,a),p(6.279,.644,a+.112),p(7.307,.644,a+.112),p(7.307,.644,a),wood);
  }
  for(const t of [-.167,.201])k.rod(p(6.279,.606,t),p(7.307,.606,t),.037,paint);
}

export function swings(k){
  k.barrel(0,0,[[-.15,1.676,0x87877a],[.398,.973,0xaca993],[1.693,.952,primer],
    [1.816,.711,0x927e64],[1.97,.68,iron]],12);
  k.barrel(0,0,[[1.791,.259,lacquer],[4.309,.397,iron],[4.434,1.809,lacquer],
    [4.603,1.83,iron],[4.941,.749,0x8caabd],[5.627,.638,0xb5c8ca],
    [5.939,.329,0xb5c8ca],[6.247,.332,0x466990],[6.677,.036,cream],[6.982,.035]],12);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+.062,c=Math.cos(a),s=Math.sin(a);
    const p=(r,h,v=0)=>[c*r-s*v,h,s*r+c*v];
    const paint=i%2?rose:aqua;
    k.rod(p(.622,1.829),p(1.659,4.427),.083,i%2?primer:lacquer);
    k.rod(p(.713,4.947),p(1.641,4.538),.125,iron);
    k.rod(p(.479,5.281),p(6.991,4.737),.042,paint);
    k.rod(p(.506,5.444),p(6.999,4.902),.041,paint);
    for(let j=0;j<=14;j++){
      const t=j/14,r=.511+6.433*t,h=5.287-.544*t;
      k.rod(p(r,h),p(r,h+.173),.053,j===9&&i===5?primer:paint);
    }
    for(const d of [-1,1])k.rod(p(6.793,4.827,d*.179),p(6.793,4.827,0),.054,iron);
    chair(k,p,paint);
  }
}

// The small round outline faces the drum ride across the path.
// Only the platform and several bright low seats are visible.
const colors=[0xcb6555,0x69a396,0xdfab59,0x488eac];

export function roundabout(k){
  k.barrel(0,0,[[.022,.947,lacquer],[.235,1.012,cream],[.44,.416,iron],
    [1.274,.256,cream],[1.398,.444,0xc97054],[1.824,.236,0xb95d4b],
    [1.98,.076,cream],[2.691,.053]],12);
  for(let i=0;i<8;i++){
    const t=i*Math.PI/4,c=Math.cos(t),s=Math.sin(t);
    const p=(r,h,v)=>[c*r-s*v,h,s*r+c*v];
    const col=colors[i%4];
    for(const d of [-1,1]){
      k.rod(p(.583,.296,.236*d),p(3.17,.233,.43*d),.059,col);
      k.rod(p(.164,1.324,0),p(2.541,.291,.36*d),.032,cream);
      k.rod(p(2.664,.327,d*.461),p(3.724,.327,d*.461),.046,iron);
      k.rod(p(3.31,.884,d*.689),p(3.313,.49,d*.452),.021,iron);
    }
    const pt=(j,L,r,h)=>{
      const a=j*Math.PI/6;
      return p(3.228+Math.cos(a)*L,h,r*Math.sin(a));
    };
    for(let j=0;j<12;j++){
      const a=pt(j,.536,.584,.376),b=pt(j+1,.536,.584,.376);
      const A=pt(j,.718,.737,.921),B=pt(j+1,.718,.737,.921);
      k.face(a,b,B,A,col,.587);
      k.face(p(3.228,.391,0),a,b,null,iron);
      k.rod(A,B,.032,cream);
      const h=j>=6?.321:.071;
      k.face(A,B,pt(j+1,.689,.757,.921+h),pt(j,.689,.757,.921+h),col,.81);
    }
    k.face(p(2.69,.704,-.322),p(3.779,.704,-.322),
      p(3.779,.704,-.026),p(2.69,.704,-.026),0x845e44);
  }
}

const ochre=0xd1ac52,reed=0x557d69,scarlet=0xb4514a;
const shades=[0x4d8cab,reed,ochre,scarlet];

// One open end, a white enamel lining and a pair of back-to-back
// supports for the side seats. Leave a gap in the roof grille.
function drum(k,p,color){
  const rim=(i,r,w)=>{
    const t=Math.PI*i/10;
    return p(w,1.331+r*Math.cos(t),r*Math.sin(t));
  };
  for(let j=0;j<20;j++){
    const a=(r,w)=>rim(j,r,w),b=(r,w)=>rim(j+1,r,w);
    if(j>1&&j<18)k.face(a(.987,3.613),b(.987,3.613),b(.987,4.749),a(.987,4.749),cream,.738);
    if(j>1&&j<18){
      k.face(b(1.021,3.58),a(1.021,3.58),a(1.021,4.79),b(1.021,4.79),color,.892);
    }else{
      k.rod(a(1.021,3.613),a(1.021,4.776),.014,cream);
      k.rod(a(1.021,3.577),b(1.021,3.577),.022,color);
    }
    const r=j>=7&&j<13?.851:.937;
    k.face(a(1.023,4.79),b(1.023,4.79),b(r,4.766),a(r,4.766),color);
    k.face(a(1.022,3.578),a(.722,3.571),b(.722,3.571),b(1.022,3.578),color);
    k.face(p(3.619,1.331),a(.99,3.619),b(.99,3.619),null,cream,.793);
  }
  for(const d of [-1,1]){
    const z=d*.693;
    k.face(p(3.718,.787,z),p(4.682,.787,z),p(4.682,.787,d*.381),p(3.718,.787,d*.381),reed);
    k.face(p(3.718,.787,z),p(4.682,.787,z),p(4.682,1.46,d*.867),p(3.718,1.46,d*.867),cream);
    for(const x of [3.782,4.671]){
      k.rod(p(x,.787,d*.39),p(x,.464,d*.39),.022,iron);
      k.rod(p(x,1.115,d*.731),p(x,1.115,d*.39),.022,color);
      k.rod(p(x,1.115,d*.39),p(x,.77,d*.39),.022,color);
    }
    k.rod(p(4.768,.531,.49*d),p(4.768,1.428,.49*d),.021,color);
  }
  k.rod(p(4.755,1.307,-.49),p(4.755,1.307,.49),.021,cream);
}

export function drums(k){
  k.barrel(0,0,[[.031,1.129,cream],[.227,.882,cream],[1.282,.758,iron],
    [1.754,1.008,cream],[1.818,1.034,iron],[2.041,.313,cream],
    [2.316,.312,ochre],[2.457,.118,cream],[5.937,.051,scarlet],
    [6.068,.185,scarlet],[6.272,.215,0xda7366],[6.372,.081]],12);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+.397,c=Math.cos(a),s=Math.sin(a);
    const p=(r,h,v=0)=>[c*r-s*v,h,s*r+c*v];
    const col=shades[i%4];
    for(const t of [-1,1]){
      k.rod(p(.563,1.744,t*.251),p(3.649,1.349),.045,col);
      k.rod(p(.53,1.075,t*.236),p(3.649,1.349),.035,col);
      k.rod(p(1.806,1.164,t*.128),p(.598,1.738,t*.236),.021,col);
    }
    k.rod(p(.307,2.065),p(3.649,1.349),.044,col);
    k.rod(p(3.29,1.349),p(3.688,1.349),.137,iron);
    k.rod(p(.677,1.971),p(0,4.736),.011,ochre);
    drum(k,p,col);
  }
}

export function distant(m,i,h){
  const tall=[6.031,6.38,2.83][i];
  m.disc(0,0,i===0?.591:.31,h,h+tall-.553,i===0?lacquer:cream,8);
  m.disc(0,0,.203,h+tall-.553,h+tall,i===1?scarlet:0x62849f,6);
  for(let j=0;j<8;j++){
    const radius=[5.79,4.2,3.229][i],top=[4.213,1.348,.525][i];
    const y=h+[.574,1.331,.746][i],paint=colors[j%4];
    const a=Math.PI*j/4+[.062,.397,0][i];
    const x=radius*Math.cos(a),z=radius*Math.sin(a);
    m.beam([0,h+top+.438,0],[x,h+top,z],.168,paint);
    if(!i)m.beam([x,h+top,z],[x,y,z],.059,iron);
    const r=[.438,.871,.648][i];
    m.box(x,z,2*r,2*r,y-r*.684,y+r*.913,paint);
  }
}
