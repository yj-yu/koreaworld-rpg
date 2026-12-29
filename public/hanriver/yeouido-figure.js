import { shapes, tube } from './yeouido-primitives.js';
const TAU=Math.PI*2, white=0xf6f3e8, ink=0x202730;

// One smooth, posed mesh per outfit, shared by all its instances.
// Local +Z faces the person across the mat. Heights are in metres.
export function figure(g,style,seated,sport,performer=false) {
  const skin=[0xd89d77,0xf2c29d,0xe8ad89,0xc48c69,0xe4b192,0xeab994][style];
  const shirt=[0x285568,0xe3d3b9,0x924f45,0x3e6654,0xd8ac52,0x9eafc8][style];
  const jeans=[0x253345,0x495c71,0x36414c,0x968573,0x25354b,0x405572][style];
  const hair=[0x2d221e,0x402a22,0x201e1c,0x221c1a,0x30251e,0x362a26][style];
  const long=style%2===1, scale=long?.89:1;
  const chair=seated==='chair';
  const hips=chair?.627:seated?.155:.885, lean=seated?[.075,.028,.12,-.028,.065,.03][style]:style===3?.125:.025;
  const shoulder=hips+.495, head=hips+.693;
  const phase=style*1.42, tag=[1,phase],still=[0,phase];
  const forward=h=>lean*Math.max(0,Math.min(1,(h-hips)/.5));
  const p=(x,h,z=0)=>[x,h,forward(h)+z];
  const {oval}=shapes(g);
  const capsule=(a,b,r,s,col,t=tag,n=8)=>tube(g,a,b,r,s,col,t,n);
  function profile(rows,col,t=tag,n=14,fold=0) {
    const rings=rows.map(([x,h,z,w,d],i)=>Array.from({length:n},(_,j)=>{
      const a=TAU*j/n, r=1+fold*Math.sin(a*5+i*.34);
      return [x+w*r*Math.cos(a),h,z+d*r*Math.sin(a)];
    }));
    g.rings(rings,col,t);
  }
  const body=(rows,col,fold=0)=>profile(rows.map(([h,w,d,z=0])=>
    [0,h+hips,forward(h+hips)+z,w*scale,d]),col,tag,18,fold);
  // Loose fabric at the waist, shoulder slope, neckline and stitched hems.
  body([[-.055,.04,.04],[-.043,.191,.126],[.002,.193,.127],[.028,.183,.119],
    [.055,.19,.126],[.11,.175,.117],[.19,.159,.103],[.31,.18,.115,.008],
    [.395,.197,.12,.005],[.46,.197,.105],[.498,.177,.089],
    [.526,.116,.076],[.536,.078,.066],[.507,.041,.045]],shirt,.032);
  body([[-.042,.194,.129],[-.024,.194,.129]],style===1?0xc4ac94:shirt,.022);
  if(style===0||style===5) for(const h of [.283,.31,.337])
    body([[h,.187,.124,.008],[h+.011,.19,.125,.008]],0xe8e4db);
  capsule(p(0,shoulder),p(0,head-.045),.063,.052,skin);
  body([[.522,.091,.075],[.544,.083,.068],[.544,.061,.052]],style===2?0xe8d6bd:shirt);
  const yaw=[-.10,.16,-.21,.18,.055,-.13][style];
  const face=(x,h,z)=>{
    const tilt=sport==='ride'?-.41:0,front=Math.cos(yaw)*z-Math.sin(yaw)*x;
    return [Math.cos(yaw)*x+Math.sin(yaw)*z,head+h*Math.cos(tilt)-front*Math.sin(tilt),
      lean+.024+front*Math.cos(tilt)+h*Math.sin(tilt)];
  };
  const headRows=(rows,col)=>g.rings(rows.map(([h,w,d,z])=>Array.from({length:18},(_,i)=>{
    const a=TAU*i/18;
    return face(w*Math.cos(a),h,z+d*Math.sin(a));
  })),col,tag);
  headRows([[-.124,0,0,.052],[-.118,.036,.046,.041],[-.098,.061,.072,.023],
    [-.056,.078,.091,.008],[-.022,.088,.095,.006],[.016,.088,.093,.002],
    [.045,.088,.1,0],[.087,.079,.084,-.006],[.116,.047,.059,-.013],[.13,0,0,0]],skin);
  // Nasal bridge, eyelids, brows and ears sit on the head, including when turned.
  headRows([[-.054,0,0,.094],[-.044,.014,.013,.103],[-.033,.011,.015,.105],
    [.013,.006,.006,.093],[.022,0,0,.092]],skin);
  capsule(face(-.019,-.076,.095),face(0,-.079,.097),.002,.003,0x945646);
  capsule(face(0,-.079,.097),face(.019,-.076,.095),.003,.002,0x945646);
  for(const s of [-1,1]) {
    oval(face(s*.087,-.023,-.008),.013,.026,.016,skin,tag);
    oval(face(s*.034,-.007,.092),.0135,.0042,.0038,0x372725,tag);
    capsule(face(s*.018,.014,.096),face(s*.043,.019,.084),.0033,.004,hair);
    capsule(face(s*.043,.019,.084),face(s*.056,.014,.074),.004,.001,hair);
  }
  // Swept fringe and a layered cap with a lower hairline behind each ear.
  const hairRows=[];
  for(let j=0;j<=7;j++) hairRows.push(Array.from({length:24},(_,i)=>{
    const a=TAU*i/24,front=Math.sin(a), fringe=.015*Math.sin(a*6+phase)+.006*Math.sin(a*11);
    const base=front>.60?.05+fringe:front>.08?-.007+fringe:long?-.118:-.061;
    const t=j/7,h=base+((style>=4?.135:.155)-base)*t;
    const r=Math.sqrt(Math.max(0,1-(Math.max(0,h-.024)/.131)**2));
    const radius=style>=4?.097:.104;
    return face(radius*r*Math.cos(a)-t*.006,h,.119*r*front-.012);
  }));
  g.rings(hairRows,hair,tag);
  // Anchor a continuous crown beneath the layered strands.
  oval(face(0,.059,-.015),.098,.085,.111,hair,tag,14);
  if(style<4)for(let j=0;j<10;j++){
    const u=(j-4.5)*.016,v=.106*Math.sqrt(1-(u/.106)**2);
    const end=face(u,.029+.019*Math.sin(j*.45+phase),v-.004);
    const mid=face(u*.85-.017,.101,v*.8);
    capsule(face(-.012,.137,-.013),mid,.015,.017,hair,tag,6);
    capsule(mid,end,.017,.002,j%3?hair:0x392b27,tag,6);
  }
  if(long) {
    oval(face(0,-.105,-.078),.099,.166,.061,hair,tag,10);
    if(style===1) {
      oval(face(0,.094,-.111),.061,.059,.06,hair,tag,8);
      capsule(face(0,.071,-.124),face(.044,-.224,-.17),.042,.022,hair);
    } else for(const s of [-1,1])
      capsule(face(.076*s,-.023,-.053),face(.094*s,-.25,.018),.032,.019,hair);
  }
  if(sport==='ride'){
    headRows([[.015,.119,.152,-.012],[.093,.116,.148,-.018],[.158,.088,.11,-.016],[.188,0,0,-.02]],white);
    for(const s of [-1,1]){
      capsule(face(.093*s,.04,0),face(.036*s,-.116,.045),.009,.008,ink);
      oval(face(.044*s,.155,-.012),.016,.017,.08,ink,tag,10);
      oval(face(.044*s,-.006,.096),.05,.024,.016,ink,tag,10);
    }
  }
  if(style===4 || style===5) {
    headRows([[.022,.111,.134,-.008],[.075,.11,.131,-.01],[.123,.093,.119,-.01],[.157,.058,.071,-.01],[.169,0,0,-.01]],style===4?0x314264:0xe3ceab);
    oval(face(0,.031,.083),style===4?.093:.164,.01,style===4?.102:.159,style===4?0x314264:0xe3ceab,tag,12);
  }
  if(sport)return;
  for(const s of [-1,1]) {
    const hip=[s*.085,hips,.006];
    const bent=seated && !chair && style%3===1 && s===1;
    const knee=chair?[s*.105,.49,.407]:seated?[s*(bent?.13:.273),bent?.45:.165,.29]:[s*.113,.49,s*.068+.025];
    const ankle=chair?[s*.104,.084,.439]:seated?[s*(bent?.135:-.048),.091,.41+s*.052]:[s*.154,.087,s*.116];
    const mid=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t);
    const shorts=!performer&&!seated&&style!==1;
    capsule(hip,knee,.098,.077,jeans,still,10);
    oval(knee,.079,.079,.079,jeans,still,10);
    if(shorts) {
      const hem=[knee[0],knee[1]-.035,knee[2]];
      capsule(mid(hip,knee,.8),hem,.086,.083,jeans,still,12);
      capsule(hem,[hem[0],hem[1]-.012,hem[2]],.084,.060,jeans,still,12);
    }
    const calf=mid(knee,ankle,.34);
    capsule(knee,calf,shorts?.059:.077,shorts?.062:.068,shorts?skin:jeans,still);
    capsule(calf,ankle,shorts?.062:.068,shorts?.037:.053,shorts?skin:jeans,still);
    capsule(mid(knee,ankle,.86),ankle,.051,.051,0xe1e0d8,still);
    const [u,,v]=ankle;
    profile([[u,.018,v+.04,.058,.119],[u,.039,v+.04,.063,.122],[u,.08,v+.026,.059,.105],
      [u,.113,v-.01,.055,.066],[u,.118,v-.01,0,0]],style===3?0x393935:0xece6d9,still,10);
    profile([[u,.012,v+.04,.056,.116],[u,.018,v+.04,.064,.125],[u,.037,v+.04,.064,.125]],0xb5b3ad,still,10);
    for(let j=0;j<3;j++) capsule([u-.03,.099-j*.008,v+.034+j*.019],[u+.03,.099-j*.008,v+.034+j*.019],.004,.004,0xf8f8f2,still,4);
    if(performer)continue;
    const joint=p(s*.177*scale,shoulder-.045);
    const elbow=p(s*.23*scale,hips+.218,chair?.141:seated?.105:.008);
    const raised=(style===0||style===3)&&s===1;
    const wrist=chair?p(s*.171,hips+.303,.357):raised?p(s*.14,hips+.39,.265):seated?p(bent?s*.215:s*.174,hips+(bent?.35:.11),bent?.194:.273)
      :p(s*.208,hips-.025,.102+style*.022);
    const cuff=mid(joint,elbow,long?.57:.81);
    oval(joint,.077,.078,.083,shirt,tag,8);
    capsule(joint,cuff,.078,.069,shirt,tag,10);
    capsule(mid(joint,cuff,.90),cuff,.072,.071,shirt,tag,10);
    capsule(cuff,mid(joint,elbow,long?.60:.84),.068,.047,shirt,tag,10);
    capsule(cuff,elbow,.052,.045,skin);
    oval(elbow,.046,.046,.046,skin,tag);
    capsule(elbow,wrist,.048,.028,skin);
    const hand=mid(elbow,wrist,1.17);
    capsule(wrist,hand,.029,.032,skin);
    oval(hand,.033,.038,.039,skin,tag,8);
    for(let finger=0;finger<4;finger++){
      const offset=(finger-1.5)*.014;
      const joint=[hand[0]-.012*s,hand[1]+offset,hand[2]+.023];
      const tip=[hand[0]-(raised?.055:.028)*s,hand[1]+offset-(raised?0:.019),hand[2]+.055-Math.abs(offset)*.32];
      capsule(joint,tip,.009,.006,skin,tag,5);
    }
    oval([hand[0]-s*.026,hand[1]+.01,hand[2]+.014],.015,.025,.016,skin,tag);
    if(raised) {
      const [a,b,c]=hand;
      profile([[a-.034,b-.063,c,.031,.031],[a-.034,b+.056,c,.043,.043]],0xe6cfad,tag,10);
      oval([a-.034,b+.058,c],.046,.009,.046,0x372d26,tag,10);
    }
  }
}
