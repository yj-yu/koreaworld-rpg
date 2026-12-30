// Green single car. The winter photograph of 1115 shows a raked
// two-piece corner, three four-leaf doors and three bays between doors.
// The hidden side, rear, running gear and dimensions are estimates.
import {PI,cos,sin} from './model-kit.mjs';

const sides=[-1,1];
const paint=0xe6e9e6,stripe=0x197d75,shoe=0x374043,shade=0x1c272d;
const enamel=0xa4b6bd,claret=0x713834,bright=0xffffff;
const height=3.18,width=1.222;
const doors=[-5.67,-.45,4.77];

function vestibule(m,x,entrance){
  const a=x-.64,b=x+.64;
  if(!m.near){
    m.face([a,.34,1.24],[b,.34,1.24],[b,2.8,1.24],[a,2.8,1.24],bright,9);
    return;
  }
  entrance(m,a,b,1.24,4);
  const back=.595;
  m.face([a,.65,back],[b,.65,back],[b,2.82,back],[a,2.82,back],bright,13);
  for(const f of [a,b]){
    m.face([f,.34,width],[f,.34,back],[f,2.84,back],[f,2.84,width],0x596767);
    m.beam([f,2.82,1.224],[f,.36,1.224],.05,shoe);
    const u=f+(x-f)*.13;
    m.beam([u,.54,.802],[u,2.06,.802],.044,0xd2a248);
  }
  for(let j=0;j<3;j++){
    const z=1.266-j*.214,y=.356+j*.17;
    m.face([a,y-.14,z],[b,y-.14,z],[b,y,z],[a,y,z],shoe);
    m.face([a,y,z],[b,y,z],[b,y,z-.22],[a,y,z-.22],j===0?enamel:0x938f84);
  }
}

function side(m,s,entrance){
  const rect=(a,b,y,t,r,col,cell=0)=>{
    if(s<0)[a,b]=[b,a];
    m.face([a,y,s*r],[b,y,s*r],[b,t,s*r],[a,t,s*r],col,cell);
  };
  function wall(a,b){
    rect(a,b,.72,1.428,width,stripe);
    rect(a,b,1.428,height,width,paint);
    let u=a;
    for(const c of [-3.98,3.98]){
      const x=Math.max(u,c-1.34),v=Math.min(b,c+1.34);
      if(v<=x)continue;
      if(x>u)rect(u,x,.42,.72,width,paint);
      u=v;
    }
    if(b>u)rect(u,b,.42,.72,width,paint);
    if(m.near)rect(a,b,.68,.72,width+.018,0xadbeba);
  }
  if(s>0){
    let last=-6.51;
    for(const x of doors){
      wall(last,x-.64);
      rect(x-.64,x+.64,2.8,height,width,paint);
      vestibule(m,x,entrance);
      last=x+.64;
    }
    wall(last,6.51);
  }else wall(-6.51,6.51);
  for(let i=0;i<=8;i++){
    if(s>0&&i%4===0)continue;
    const x=-5.67+i*1.305;
    rect(x-.607,x+.607,1.782,2.978,width+.026,shoe);
    rect(x-.565,x+.565,1.816,2.944,width+.052,bright,i%3+1);
    if(!m.near)continue;
    rect(x-.61,x+.61,1.756,1.788,width+.038,enamel);
    m.beam([x-.59,2.576,s*1.309],[x+.59,2.576,s*1.309],.044,shade);
    m.beam([x-.59,1.79,s*1.274],[x-.59,2.96,s*1.274],.047,shoe);
  }
  rect(5.56,6.426,1.746,3.046,1.252,shade);
  rect(5.596,6.39,1.795,3.007,1.282,bright,12);
  if(!m.near)return;
  rect(-3.59,-2.91,1.474,1.7,1.252,bright,8);
  for(const x of [-3.38,1.48,3.48]){
    rect(x-.166,x+.166,.954,1.252,1.264,shoe);
    for(let i=0;i<5;i++){
      const y=.97+.06*i;
      m.face([x-.16,y,1.32*s],[x+.16,y,1.32*s],
        [x+.16,y+.042,1.27*s],[x-.16,y+.042,1.27*s],enamel);
    }
  }
  for(const x of [-4.86,3.87,5.93]){
    m.box(x,1.26*s,.154,.064,1.54,1.62,x>5?0xca7629:0x95382c);
  }
  m.beam([-6.51,3.167,1.249*s],[6.51,3.167,1.249*s],.074,0xe2e4e3);
}

// Raked glazing, inset double lamps, a narrow horizontal bumper and
// separate mirror stalks. The teal band returns around the corners.
function cab(m,d,fine){
  const pt=(z,y,lip=0)=>[d*(6.88+lip-Math.max(0,y-1.42)*.077),y,d*z];
  const panel=(w,lo,hi,col,cell=0,lip=0)=>{
    const p=(s,h)=>pt(w*s,h,lip);
    m.face(p(1,lo),p(-1,lo),p(-1,hi),p(1,hi),col,cell);
  };
  panel(1.049,.602,.72,paint);
  panel(1.049,.72,1.428,stripe);
  panel(1.049,1.428,3.204,paint);
  panel(.961,1.688,3.076,shade,0,.022);
  panel(.913,1.736,3.03,bright,d>0?7:3,.047);
  panel(.336,1.164,1.411,bright,8,.026);
  for(const s of sides){
    const wrap=(a,b,col)=>m.face([6.51*d,a,1.222*s*d],pt(s*1.049,a),
      pt(s*1.049,b),[6.51*d,b,1.222*s*d],col);
    wrap(.42,.72,paint);wrap(.72,1.428,stripe);
    wrap(1.428,3.203,paint);
    m.tri(pt(s*1.049,3.204),[6.51*d,3.204,s*d*1.222],
      [6.51*d,3.204,s*d*1.049],paint);
  }
  const end=pt(0,3.204)[0]*d;
  m.face([6.51*d,3.204,1.049],[6.51*d,3.204,-1.049],
    [end*d,3.204,-1.049],[end*d,3.204,1.049],enamel);
  m.box(6.943*d,0,.19,2.187,.59,.73,paint);
  m.box(6.938*d,0,.381,.194,.313,.463,shade);
  for(const s of sides){
    const col=d>0?5:6;
    if(!m.near){m.box(6.89*d,.617*s,.1,.21,.9,1.12,bright,col);continue;}
    m.box(7.023*d,.543*s,.104,.215,.57,.75,shade);
    const eye=(t,r,l)=>pt(s*.614+r*cos(t),1.016+r*sin(t),l);
    const n=fine?20:12;
    for(let i=0;i<n;i++){
      const a=i*PI*2/n,b=(i+1)*PI*2/n;
      m.face(eye(a,.143,.004),eye(b,.143,.004),eye(b,.114,.109),eye(a,.114,.109),shade);
      m.face(eye(a,.114,.109),eye(b,.114,.109),eye(b,.09,.131),eye(a,.09,.131),enamel);
      m.tri(eye(0,0,.151),eye(a,.09,.131),eye(b,.09,.131),bright,col);
    }
    m.beam(pt(.32*s,1.123,.051),pt(0,1.068,.051),.041,enamel);
    if(d<0)continue;
    const arm=[6.965,2.754,s*1.532];
    m.beam(pt(s*.991,2.942,.044),arm,.037,shade);
    m.beam(arm,[6.915,2.514,s*1.567],.042,shade);
    m.box(6.915,1.571*s,.091,.151,2.263,2.549,shade);
    m.box(6.863,1.571*s,.021,.116,2.29,2.517,enamel);
  }
  if(!m.near)return;
  m.beam([6.912*d,1.072,0],[6.97*d,1.072,0],.124,claret,8);
  m.box(7.039*d,0,.288,.346,.29,.36,shoe);
  if(d<0)return;
  m.beam(pt(.138,1.721,.085),pt(-.622,1.892,.086),.032,shade);
  m.beam(pt(-.526,1.692,.083),pt(-.927,2.494,.088),.035,shade);
  m.box(6.662,0,.127,1.863,3.195,3.26,0xb8c5c6);
}

// Springs, brake shoes, centre bearing and axle caps. The return rods
// run behind the wheels, just inside the skirt.
function carriage(m,x,fine,wheel){
  m.box(x,0,2.064,1.327,.344,.568,shoe);
  for(const s of sides){
    for(const t of sides)wheel(m,x+t*.74,s);
    if(!m.near)continue;
    m.beam([x-.971,.432,s*.967],[x+.971,.432,s*.967],.152,shoe);
    m.box(x,s*.958,.659,.124,.1,.198,shade);
    m.beam([x,.212,.95*s],[x,.436,.95*s],.083,shoe);
    for(const t of sides){
      const u=x+t*.74;
      m.beam([u,.34,.918*s],[u,.34,1.062*s],.223,0x646c71,fine?10:6);
      m.beam([u,.34,1.062*s],[u,.34,1.088*s],.127,enamel,fine?8:5);
      const v=u-.32*t;
      m.beam([v,.19,s*.972],[v,.628,s*.972],.087,shade);
      for(let i=0;i<3;i++){
        const y=.455+.055*i;
        m.beam([v-.089,y,s*.982],[v+.089,y+.025,s*.982],.042,0x79817c);
      }
    }
  }
}

function diamond(m){
  const x=4.193;
  m.box(x,0,1.66,1.225,3.273,3.415,shoe);
  for(const d of sides){
    const pivot=x+.5*d,knee=x+1.39*d;
    for(const s of sides){
      const a=[pivot,3.565,s*.473],b=[knee,4.511,s*.52];
      m.beam(a,b,.076,claret);m.beam(b,[x+.062*d,5.373,s*.455],.052,shade);
      if(!m.near)continue;
      m.beam(a,[pivot,3.255,s*.473],.17,claret,6);
      m.beam([pivot,3.425,s*.473],[pivot,3.496,s*.473],.227,0x814e39,6);
      m.beam(b,[x+.064*d,5.365,0],.038,shoe);
      m.beam([x+.042*d,3.633,s*.168],[x+.732*d,3.728,s*.168],.098,claret,6);
    }
    m.beam([pivot,3.578,-.554],[pivot,3.578,.554],.107,claret);
    m.beam([knee,4.511,-.542],[knee,4.511,.542],.074,shade);
    m.box(x+d*.081,0,.058,1.58,5.354,5.423,shade);
    for(const s of sides)m.beam([x+d*.079,5.406,s*.776],[x+d*.078,5.254,s*.984],.052,shoe);
  }
  if(!m.near)return;
  m.beam([x+.028,3.307,.177],[-4,3.313,.177],.057,shoe);
  for(const u of [-3.876,-1.476,1.176]){
    m.box(u,0,.744,.795,3.257,3.36,0xb2c0be);
    for(let i=-3;i<=3;i++)
      m.beam([u+i*.082,3.375,-.325],[u+i*.082,3.375,.325],.06,enamel);
  }
}

export function chongjinCar(m,fine,wheel,entrance){
  m.box(0,0,13.02,2.451,3.178,3.274,paint);
  m.box(0,0,13.608,1.125,.562,.741,shade);
  m.box(0,0,12.951,1.121,.742,1.431,shade);
  for(const s of sides){
    side(m,s,entrance);cab(m,s,fine);
    carriage(m,s*3.98,fine,wheel);
  }
  diamond(m);
}
