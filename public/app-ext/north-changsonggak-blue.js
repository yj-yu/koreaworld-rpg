// Turquoise hipped roofs and long rows of paired windows on the
// main street. The two rear walls face the restaurant courtyard.
const snow=0xe9e5d7,cream=0xf4e3b9,glass=0x455961;
const sand=0xab936f,plinth=0x80796d,jade=0x75a398,teal=0x39797c;
function hip(m,x,z,h,w,d,rise){
  const r=w/2,a=w/2-d*.355,b=d/2;
  const p=(i,j,y=h)=>[x+i,y,z+j];
  const cap=h+rise;
  for(const s of [-1,1]){
    const face=(pts,c)=>m.face(s>0?pts:pts.reverse(),c);
    face([p(-r,s*b),p(r,s*b),p(a,s*.124,cap),p(-a,s*.124,cap)],0x4f9396);
    face([p(s*r,b),p(s*r,-b),p(s*a,-.124,cap),p(s*a,.124,cap)],teal);
  }
  m.block(x,cap-.081,z,a*2+.458,.185,.354,0x256167);
  m.block(x,h-.208,z,w,.229,d,snow);
}
export function homes(m){
  const u=-16.128,v=49.376,w=39.988,d=15.992;
  m.block(u,-1.83,v,w+.099,2.81,d+.18,plinth);
  m.block(u,.962,v,w,12.204,d,snow);
  hip(m,u,v,13.248,41.712,17.713,1.904);
  for(const s of [-1,1]){
    const z=v+8.042*s;
    for(const x of [-26.155,-6.07]){
      m.block(x,.657,z,3.864,12.543,.46,jade);
      m.block(x,-.173,z+.229*s,2.091,3.56,.172,0x486160);
      m.block(x,3.137,z+.504*s,3.224,.209,1.142,snow);
      for(let j=0;j<3;j++)m.pane(x,4.242+3.071*j,z+.29*s,1.676,1.667,glass,s);
    }
    for(let j=0;j<4;j++){
      const h=1.712+3.016*j;
      for(const x of [-34.09,-30.23,-21.988,-18.08,-14.047,-10.036,-1.987,1.845]){
        m.pane(x,h,z,2.233,1.634,glass,s);
      }
      for(const t of [-1,1])m.pane(u+s*20.054,h,v+t*3.936,1.759,1.623,glass,0,-s);
      m.block(u,h-.374,z,w,.171,.289,j?snow:sand);
    }
  }
  m.hit(u,v,w,d,15.218);
}

export function store(m){
  const x=23.653,z=50.604,w=20.291,d=14.161;
  m.block(x,-1.708,z,w+.135,1.571,d+.143,plinth);
  m.block(x,-.17,z,w,5.987,d,cream);
  hip(m,x,z,6.011,21.875,15.84,1.67);
  for(const s of [-1,1]){
    const v=z+s*7.152;
    for(const j of [-7.664,-3.958,3.958,7.664]){
      m.pane(x+j,.416,v,2.844,1.942,glass,s);
      m.pane(x+j,3.578,v,2.151,1.45,glass,s);
    }
    m.block(x,-.616,v,2.435,3.08,.322,0x5e4f3f);
    m.block(x,2.591,v,w+.24,.577,.53,snow);
    m.pane(x,3.509,v,2.951,1.522,glass,s);
    const end=x+10.186*s;
    for(const v of [z-4.531,z,z+4.531]){
      m.pane(end,.378,v,2.698,2.043,glass,0,-s);
      m.pane(end,3.498,v,2.187,1.517,glass,0,-s);
    }
  }
  m.hit(x,z,w,d,7.736);
}
