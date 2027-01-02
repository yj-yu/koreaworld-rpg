// Four enamel letters on short brackets. Model their side faces
// as well as the light front so the sign is legible from the steps.
export function nameplate({face,box}){
  let x=-2.981;
  const draw=(a,b,c,d)=>{
    const p=[a,b,c,d].map(([u,v])=>[x+1.324*(u-.5),8.236+v*1.32,.741]);
    const rear=p.map(([u,v])=>[u,v,.496]);
    face(...p,0xfffbee);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face(p[j],p[i],rear[i],rear[j],i===0?0x786055:0x9c8980);
    }
  };
  const rect=(a,b,c,d)=>draw([a,b],[c,b],[c,d],[a,d]);
  const stem=(lo,arm=false)=>{
    rect(.698,lo,.826,.99);
    if(arm)rect(.825,lo+.52*(.99-lo),.996,lo+.52*(.99-lo)+.104);
  };
  const top=()=>{
    rect(.03,.849,.602,.956);
    draw([.006,.508],[.093,.431],[.369,.854],[.244,.854]);
    draw([.274,.733],[.547,.435],[.631,.516],[.344,.82]);
  };
  for(const u of [-1,1])box(x+u*.378,8.971,.552,.057,.108,.135,0x594132);
  rect(.023,.842,.58,.955);
  rect(.46,.605,.58,.842);
  rect(.031,.499,.58,.605);
  rect(.031,.238,.154,.499);
  rect(.031,.139,.614,.238);
  stem(.017,true);
  x+=1.987;
  top();stem(.318);
  rect(.181,.062,.308,.352);
  rect(.181,.004,.859,.111);
  x+=1.987;
  draw([.011,.249],[.119,.18],[.398,.651],[.378,.963]);
  draw([.269,.64],[.551,.194],[.653,.274],[.381,.718]);
  rect(.27,.656,.398,.957);
  stem(.018);
  x+=1.987;
  top();stem(.411,true);
  const ring=(i,r)=>[.477+r*Math.cos(i*Math.PI/9),.207+r*.613*Math.sin(i*Math.PI/9)];
  for(let i=0;i<18;i++)draw(ring(i,.334),ring(i+1,.334),ring(i+1,.203),ring(i,.203));
}
