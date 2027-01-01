// Temple stones, a kiln site and a textile workshop. Dimensions follow the
// National Research Institute of Cultural Heritage record 22468 and the
// Gwangju National Museum survey of celadon sites, pp. 38 to 41.
import {PI,TAU,cos,sin,tint,TEX} from './model-kit.mjs';


const both=[-1,1];
const curve=(a,b,t)=>a+(b-a)*t;
const page=n=>(n/256-.009)/.982;
const uv=(u,v)=>[page(u),1-page(v)];
const tile=(u,v,a,b)=>[uv(u,b),uv(a,b),uv(a,v),uv(u,v)];
const ivory=0xfefcf4;
function panel(m,x,z,w,y,t,col,cell,area){
  const a=x-w*.5,b=x+w*.5;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],col,cell,area);
}
function rim(m,lo,hi,c){
  for(let i=0;i<hi.length;i++){
    const j=(i+1)%hi.length;
    m.face(lo[i],lo[j],hi[j],hi[i],tint(c,1+.041*sin(i*4.18)));
  }
}
function cap(m,pts,p,c){
  for(let i=0;i<pts.length;i++)m.tri(pts[i],pts[(i+1)%pts.length],p,c);
}
// Rough chips of rock, or the lobes of a crown, with no hidden bottom.
function lump(m,x,z,w,d,b,h,c,s,n=6){
  const a=[],q=[];
  for(let i=0;i<n;i++){
    const t=s+TAU*i/n;
    const dx=w*cos(t)*(.94+.1*sin(7.2*t)),dz=d*sin(t)*(.95+.098*cos(4.8*t));
    a.push([x+dx,b,z+dz]);
    const r=.66+.15*sin(8*t+s);
    q.push([x+r*dx,b+h*(.72+.14*cos(t*5)),z+r*dz]);
  }
  rim(m,a,q,c);cap(m,q,[x+w*.04,b+h,z-d*.094],tint(c,1.07));
}
function cypress(m,x,z,y,h,w,k){
  const base=y+h*.162,col=tint(0x466339,1+.116*sin(k));
  if(!m.near){
    m.ring(x,z,w*.85,w*.84,base,w*.21,w*.21,y+h,col,5,null);
    return;
  }
  m.rect(x,z,.277,.277,base+h*.57);
  m.beam([x,y-.15,z],[x,y+h*.737,z],.176,0x645441,5);
  for(let i=0;i<3;i++){
    const r=w*(1.03-i*.21);
    lump(m,x,z,r,r,base+i*h*.168,h*(.4+.047*i),tint(col,.87+i*.067),k+i,7);
    for(let j=0;j<4;j++){
      const a=k+j*1.58+i;
      lump(m,x+r*.61*cos(a),z+r*.61*sin(a),r*.45,r*.43,base+(i+.2)*h*.167,h*.23,tint(col,.935+.16*sin(a)),a,5);
    }
  }
}

// The socket, low mortise and open upper notch appear in the 2018 and
// 2020 views. The granite shoulders round off on the outer edges only.
function standard(m,s){
  // The east shaft is visibly stouter. Only the approximate four metre
  // height is attested. The two tapers and clearances are estimates.
  const slot=.418,top=s===1?3.985:4.028,extra=s>0?.046:0;
  if(!m.near){
    m.box(s*(.66+extra*.5),0,.49+extra,.646,-.075,top,0xb4a894);
    return;
  }
  m.rect(s*(.668+extra*.5),0,.488+extra,.66,top);
  const rows=[
    [-.11,.624,.413],[.086,.56,.364],[.287,.519,.348],[.46,.516,.343],
    [1.67,.486,.33],[2.26,.47,.325],[2.308,.475,.319],
    [top-.422,.43,.298],[top-.19,.421,.291],[top-.091,.377,.274],
    [top-.029,.293,.247],[top,.193,.209]
  ];
  function profile(i){
    const [y,w,d]=rows[i],crack=s>0&&i===5?.017:0;
    const x=slot+.009*sin(y*3+i),r=w+extra*(1-.08*y)-crack,f=.053;
    return [[x,d-f],[x+f,d],[x+r-f,d],[x+r,d-f],[x+r,-d+f],
      [x+r-f,-d],[x+f,-d],[x,-d+f]].map(([u,z])=>[u*s,y,z]);
  }
  function carve(a,b,c,d,w=1){
    const v=p=>Math.max(4,Math.min(251,249-p[1]*60.51));
    const i=s<0?58:4,j=curve(i,62-i,w);
    m.face(a,b,c,d,ivory,13,[uv(i,v(a)),uv(j,v(b)),uv(j,v(c)),uv(i,v(d))]);
  }
  for(let i=1;i<rows.length;i++){
    const a=profile(i-1),b=profile(i);
    for(let j=0;j<7;j++){
      if(j%2===0)m.face(a[j],a[j+1],b[j+1],b[j],j===0||j===4?0xbdb29f:0xa69a86);
      else carve(a[j],a[j+1],b[j+1],b[j],j===3?1:.83);
    }
    // Each opening has a recessed back and a pair of jambs.
    if(i===3||i>=8){
      for(const [j,v]of [[0,1],[7,-1]]){
        const edge=p=>[p[0],p[1],v*(i===3?.089:.074)],back=p=>[p[0]+s*.101,p[1],p[2]];
        const u=edge(a[j]),q=edge(b[j]);
        m.face(a[j],b[j],q,u,0xb7ab96);
        m.face(u,q,back(q),back(u),0x756a58);
        if(j===0)continue;
        const flip=p=>[p[0],p[1],-p[2]];
        m.face(back(u),back(q),flip(back(q)),flip(back(u)),0x483f32);
        if(i===3||i===8)m.face(u,back(u),flip(back(u)),flip(u),0x887d69);
        if(i===3)m.face(q,back(q),flip(back(q)),flip(q),0x645a49);
      }
    }else carve(a[7],a[0],b[0],b[7]);
  }
  const t=profile(rows.length-1),x=t[0][0];
  const u=[x,top,.074],v=[x+s*.101,top,.074];
  const q=[x+s*.101,top,-.074],p=[x,top,-.074];
  m.face(t[0],t[1],v,u,0xbdb39e);
  m.face(t[6],t[7],p,q,0xbdb39e);
  m.face(t[1],t[2],t[3],v,0xb7aa97);
  m.face(t[4],t[5],t[6],q,0xb7aa97);
  m.face(v,t[3],t[4],q,0xb7aa97);
}

// Only the tall heading is suggested on the three tablets. The narrow
// worn columns below it are handmade, nonverbal grooves.
function tablet(m,x,z,w,h,i){
  const d=.172-.017*i,b=.245-i*.04,base=w+.61;
  const col=[0xb5ac99,0xb4b4ac,0x9a998e][i];
  if(!m.near){
    m.box(x,z,w,d*2,-.06,h,col);
    return;
  }
  m.rect(x,z,base,d*2+.443,h);
  m.box(x,z,base+.245,1.382,-.107,.067,0xb49e7d);
  for(const s of both){
    m.box(x,z+s*.703,base+.344,.088,-.027,.136,0xcfcabd);
    m.box(x+s*(base+.284)*.5,z,.093,1.3,-.058,.134,0xbeb6a3);
  }
  m.box(x,z,base,d*2+.445,.036,b,0x898275);
  const socket=d+.147;
  m.box(x,z,base-.12,socket*2,b-.038,b+.075,tint(col,.876));
  const W=w*.5,seed=66.5+i*63;
  // Corner losses in the last tablet alter the silhouette at knee height.
  const cuts=[
    [0,0,b+.056],[.008,.012,b+.18],[.012,i===2?.108:0,h*.287],
    [.002,.002,h*.38],[i===2?.052:0,.008,h*.709],[.006,0,h-.147],
    [.073,.069,h-.085],[.193,.192,h-.023],[.34,.355,h]
  ];
  const pt=(k,s,f)=>[x+s*(W-cuts[k][s<0?0:1]),cuts[k][2],z+f*d];
  for(let k=1;k<cuts.length;k++)for(const s of both){
    const a=pt(k-1,-1,s),u=pt(k-1,1,s),q=pt(k,1,s),p=pt(k,-1,s);
    const map=([x1,y1])=>uv(seed+2+(x1-x+W)*54/w,161-156*(y1-b)/(h-b));
    if(s===1)m.face(a,u,q,p,0xfefdf6,13,[a,u,q,p].map(map));
    else m.face(a,u,q,p,col,13,tile(68,172,153,247));
    m.face(pt(k-1,s,-1),pt(k-1,s,1),pt(k,s,1),pt(k,s,-1),tint(col,.895-.052*sin(k*4)));
  }
  const n=cuts.length-1;
  m.face(pt(n,-1,1),pt(n,1,1),pt(n,1,-1),pt(n,-1,-1),tint(col,1.05));
}

export function kwangstones(m){
  for(const s of both)standard(m,s);
  // Shoulder of the western stair. The older grounds model already has
  // the separate pale information slab by the lower gate.
  tablet(m,-22.41,-25.18,1.076,2.525,0);
  tablet(m,-24.89,-25.18,.883,2.22,1);
  tablet(m,-27.12,-25.18,.845,2.125,2);
  if(!m.near)return;
  m.turf(()=>{
    m.face([-6.45,.038,-5.48],[7.65,.038,-5.48],[7.65,.038,1.36],[-6.45,.038,1.36],0x99a860);
  });
  // Worn ground under the tablet row and the clipped trees by the pond.
  // A low, irregular edge meets the existing temple lawn.
  for(let j=0;j<11;j++){
    const pt=(k,s)=>{
      const x=-30.89+.984*k+.039*cos(k*s),z=-23.496+s*(.979+.149*sin(k*3.21+s));
      return [x,.041,z];
    };
    const a=pt(j,-1),b=pt(j+1,-1),c=pt(j+1,1),d=pt(j,1);
    m.face(a,b,c,d,tint(0xcdbda6,.964+.032*sin(j+6.12)),13,tile(71,174,143,242));
    const edge=([x,,z],s)=>[x-.04,-.062,z+.413*s];
    m.turf(()=>{
      m.face(a,b,edge(b,-1),edge(a,-1),0xaaa872);
      m.face(c,d,edge(d,1),edge(c,1),0xb4b77b);
    });
  }
  for(let i=0;i<11;i++)m.box(-5.812+i*1.282,1.439,1.272,.154,-.06,.096,tint(0xc6beac,1+.041*sin(i*38)));
  m.tread(.598,1.439,14.12,.154,.096);
  const edges=[[-.469,.941],[-.467,.377],[-.45,.251],[-.469,-.525],
    [-.313,-.701],[.336,-.664],[.441,-.563],[.454,.694],[.312,.932],[-.231,.997]];
  for(let j=0;j<edges.length;j++){
    const point=(i,y)=>[edges[i][0],y,edges[i][1]],k=(j+1)%edges.length;
    m.face(point(j,-.034),point(k,-.034),point(k,.107),point(j,.107),0x978e7d);
    m.tri(point(j,.107),point(k,.107),[0,.107,0],0xe1d6c0,13,[uv(68,248),uv(154,190),uv(99,209)]);
  }
  m.tread(0,.127,.876,1.6,.107);
  m.ring(0,0,.403,.382,.077,.388,.363,.186,0xb1a795,12,0xcebfab,.11);
  m.tread(0,0,.753,.704,.185);
  cypress(m,2.316,-.687,.024,2.16,.819,4);
  cypress(m,-21.409,-21.674,.05,3.31,.776,8);
  cypress(m,-27.109,-21.392,.05,3.806,.831,4);
  cypress(m,-28.996,-21.565,.05,3.844,.862,6);
  lump(m,-1.956,-.562,1.027,.72,-.058,.86,0x47602f,2,8);
  for(let i=0;i<6;i++)lump(m,-1.915+.651*cos(i),-.52+.483*sin(i),.462,.363,.179,.62+.177*sin(i*3),0x526c39,i,6);
  m.rect(-1.9,-.53,1.36,.974,.84);
  for(let i=0;i<14;i++){
    const a=i*TAU/14;
    lump(m,2.316+.424*cos(a),-.687+.395*sin(a),.096,.081,.037,.087+.023*sin(4*i),0xd4cebc,i,5);
  }
}


// Printed p. 40 shows a rise close to 7.3 m over the long section, also
// given numerically in record 22468. The same sources list six degrees.
// Use the section for this graded model. The trench is open to view.
const grade=z=>-z*7.29/44;
const base=z=>grade(z)+.244;
const clay=0xb0825c;
const ash=0x534333;

function firingBed(m,z0,z1,r0,r1,y,c){
  const row=(z,r)=>[[-r,grade(z)+y,z],[r,grade(z)+y,z]];
  const [a,b]=row(z0,r0),[d,e]=row(z1,r1);
  m.face(a,b,e,d,c,14,tile(47,99,182,222));
}
// A fired brick lying in the incline. The light and dark layers run along
// the walls, with free-standing stones framing a gap in each firing bay.
function course(m,x,z,w,d,lo,h,k,mat){
  const l=x-w*.5,r=x+w*.5,a=z-d*.5,b=z+d*.5;
  const base1=base(a)+lo,base2=base(b)+lo;
  const pts=[[l,base1,a],[r,base1,a],[r,base2,b],[l,base2,b]];
  const top=pts.map(([x,y,z],i)=>[x,y+h+.018*sin(i+3*k),z]);
  const c=mat??tint(0xcbb293,.9+.17*sin(k*31.28));
  for(let j=0;j<4;j++){
    const n=(j+1)%4;
    if(j%2===1&&d>.42){
      const offset=4+Math.floor(23*(1+cos(k*11)));
      m.face(pts[j],pts[n],top[n],top[j],tint(c,1.13),14,
        tile(offset,88-Math.min(81,h*177),offset+Math.min(183,d*164),88));
    }else m.face(pts[j],pts[n],top[n],top[j],tint(c,.74+.088*sin(k+j)));
  }
  m.face(...top,c);
}

function kilnWall(m,s,i,a,b){
  const z=(a+b)*.5;
  const seed=1.735*i+s*.94;
  const x=s*(.538+.016*cos(5*seed)),col=0xa38060;
  const h=.247+.119*cos(seed*7.521)+.126*(1+sin(seed));
  const w=.189+.023*sin(seed);
  // Before erosion this was a long barrel vault. The breaks and surviving
  // ends follow the low wall in the excavation photographs.
  const open=i<12?s>0:s<0;
  const left=a+.381,right=b-.371;
  if(open){
    for(const f of both){
      const run=f<0?left:right;
      course(m,x,run,w,.735,-.085,h*.74+f*.037,seed+f,col);
      const u=z+f*.408;
      const dz=f*.055;
      lump(m,x+s*.059,u,.199,.112,base(u)-.065,h+.116,0x8f7b66,seed+f,6);
      if(i%3!==2)lump(m,x+s*.291,u+dz,.19,.12,base(u)-.05,h+.037,0x806751,seed,5);
    }
    course(m,x+s*.319,z,.868,.612,-.135,.17,seed,tint(ash,1.4));
  }else{
    for(let j=0;j<2;j++)course(m,x+.024*sin(j+seed),curve(a,b,.25+.5*j),w,1.1,-.084,h*.78+.077*cos(seed*4+j),seed+j,col);
  }
  for(let j=0;j<4;j++){
    const u=a+.143+(j+(j>1?1:0))*.463;
    const r=.128+.036*cos(2*j+seed);
    const y=Math.max(base(u)+.029,base(u)+h*.45);
    lump(m,x+.076*sin(j*6.76+seed),u,r,.139,y-.045,.112+.058*cos(seed+j),tint(0xa07352,1.07+.15*cos(j)),j+seed,5);
  }
}

function flue(m){
  const z=-21.25,y=base(z);
  // A round termination appears in the survey plan. Broken headers
  // suggest its rim. No chimney rises above the excavation.
  firingBed(m,-22.032,-20.58,.56,.58,.069,0x765948);
  for(let i=0;i<19;i++){
    const a=-.09+i*TAU/19,u=.563*cos(a),v=z+.563*sin(a);
    const height=.38+.134*sin(i*2.63)-.08*sin(a);
    if(i>2&&i<8)continue;
    m.frame(u,v,a,()=>{
      const bottom=grade(v)+.044;
      m.box(0,0,.191,.167,bottom,bottom+height,tint(clay,.85+.16*sin(4.7*i)));
      if(i>8&&i<16)m.box(.022,.029,.21,.166,bottom+height-.054,bottom+height+.067,tint(0x946f53,1+.082*sin(i)));
    });
  }
  for(const s of both){
    m.beam([.452*s,base(-19.04),-19.04],[.415*s,y-.027,-20.887],.223,0x9b6a4c,5);
    m.face([s*.48,y-.237,z-.374],[s*.457,y-.18,z+.694],
      [s*.46,base(-19.05),-19.05],[s*.44,base(-19.55),-19.55],ash);
  }
  // Lower end of the firebox and elongated stone apron.
  firingBed(m,21.303,22.045,.513,.494,.069,0x715442);
  for(const s of both){
    course(m,.567*s,21.657,.173,.713,-.187,.692,8+s,0x916448);
    course(m,s*.591,20.248,.212,2.029,-.095,.368,5.617*s);
  }
  course(m,0,22.017,.989,.137,-.21,.803,1,0x986c50);
  for(let i=0;i<5;i++){
    const z=19.395+i*.414;
    course(m,.019*cos(i),z,.853,.396,-.086,.121+.024*sin(i*6.4),1+i,0x94816a);
  }
}

const saggar=[[.61,.06],[.94,.35],[1,.81],[.775,.86],[.706,.416],[.481,.272]];
const drum=[[.766,.023],[.95,.203],[.989,.949],[.738,.919],[.689,.419],[.526,.257]];
const warped=[[.736,.016],[1,.136],[.973,.906],[.753,.994],[.697,.63],[.392,.344]];
const celadon=[[.376,.01],[.398,.19],[.61,.267],[.9,.62],[1,.899],[.758,.956],[.63,.54],[.326,.413]];
const flask=[[.516,.013],[.619,.144],[.94,.336],[.847,.544],[.493,.695],[.411,.809],[.562,.946],[.312,.982],[.267,.762]];
// Half-buried sherds follow the broken profile of the surviving wasters.
// Cut ends expose the thickness of the clay and unglazed foot.
function potsherd(m,x,z,y,r,h,shape,k,gap){
  const green=shape===celadon||shape===flask;
  const n=shape===celadon?10:8;
  const c=green?tint(0x658675,.953+.177*sin(k*6)):tint(0xb28a68,.9+.17*sin(k));
  const cut=shape===flask?5:shape===celadon?3:2;
  const pt=(i,j)=>{
    const [w,t]=shape[j],a=k+TAU*i/n;
    const broken=(i===1||i===6)&&j>=cut&&j<=shape.length-3;
    const dx=w*r*cos(a),dy=h*(t+.046*w*sin(a)-.078*(broken?1:0)),dz=w*r*sin(a);
    const lean=shape===flask?-.447:.196*cos(k);
    return [x+dx*cos(lean)-dy*sin(lean),y+dx*sin(lean)+dy*cos(lean),z+dz];
  };
  const last=shape.length-1;
  const lean=shape===flask?-.447:.196*cos(k);
  const bottom=h*(shape[last][1]-.05);
  for(let i=0;i<n;i++){
    for(let j=0;j<last;j++){
      if(i<gap&&j>=cut-1&&j<last)continue;
      const color=j===0?tint(c,.77):j===cut+1?tint(c,1.29):tint(c,1+.084*cos(k+i));
      if(green&&j===cut)m.face(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),0xc6e5d4,14,tile(7+13*i,232,35+13*i,251));
      else m.face(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),color);
    }
    if(i<gap){
      m.face(pt(i,cut-1),pt(i+1,cut-1),pt(i+1,last),pt(i,last),0xa98d6d);
    }
    m.tri(pt(i,last),pt(i+1,last),[x-bottom*sin(lean),y+bottom*cos(lean),z],tint(c,.66));
  }
  if(gap)for(const i of [0,gap]){
    const a=pt(i,last);
    for(let j=cut-1;j<last-1;j++)m.tri(a,pt(i,j),pt(i,j+1),tint(c,.89));
  }
}

function wasteBank(m,s){
  const point=(i,k)=>{
    const z=-22.794+i*.733;
    const t=.69*i+s;
    const edge=Math.max(0,Math.min(1,(22.8-Math.abs(z))*.85));
    const width=[.532,.766,1.339,1.913,2.655][k];
    const x=s*(width+.044*k*sin(t));
    const mound=[.472,.726,.936,.569,-.152][k];
    return [x,grade(z)-.061+edge*(mound+.087*sin(t+k)+.077*cos(7*t)),z];
  };
  for(let i=0;i<62;i++)for(let j=0;j<4;j++){
    const a=point(i,j),b=point(i+1,j),d=point(i,j+1),e=point(i+1,j+1);
    const u=5+(i*19+j*33)%164;
    m.face(a,b,e,d,tint(0xf4ddba,.85+.112*sin(i+j*2.388+s)),14,tile(u,99,u+76,215));
  }
  for(let j=0;j<61;j++){
    const [x,y,z]=point(j+1,j%3+1);
    const r=.125+.048*sin(j);
    lump(m,x,z,r,.174,y-.075,.164+.019*cos(j+s),tint(j%4?0x856149:0xa68c6c,1+.163*sin(j*11)),j,5);
  }
  // Saggar and bowl rims in the two long waste heaps. Only fragments
  // remain here. No intact museum collection is placed in the landscape.
  const objects=[
    [5,.21,saggar,4],[9,.138,celadon,3],[12,.172,drum,3],[15,.142,celadon,1],
    [18,.173,saggar,1],[24,.137,celadon,5],[26,.149,saggar,3],
    [31,.146,celadon,4],[34,.159,drum,1],[38,.09,warped,1],[41,.128,celadon,4],
    [46,.21,saggar,2],[49,.135,celadon,2],[52,.144,flask,3],
    [54,.213,saggar,1],[55,.128,celadon,4],[57,.153,drum,2],[58,.161,celadon,5]
  ];
  for(const [j,r,shape,gap]of objects){
    if(s<0&&(j===52||j%3===1))continue;
    const [x,y,z]=point(j,s>0?2:3);
    const h=shape===warped?.1:shape===flask?.309:shape===celadon?.164:.227;
    const spin=shape===flask?-.84:.702*j*s;
    potsherd(m,x,z,y-(shape===warped?.019:.043),r,h,shape,spin,gap);
  }
  for(let j=0;j<48;j++){
    const [x,y,z]=point(2+j,2+(j%2)),dx=s*(.062+.08*cos(.23*j)),c=j%3===1?0x658d76:0xb2a384;
    m.tri([x+dx,y-.105,z-.153],[x+dx+.115,y+.084,z],[x+dx-.069,y+.076,z+.108],c);
    m.tri([x+dx,y-.105,z-.153],[x+dx-.069,y+.076,z+.108],[x+dx-.162,y-.09,z],tint(c,.851));
  }
}

function kilnEarth(m,s){
  // Compact soil encroaches on the broken shoulders of the trench.
  const point=(i,j)=>{
    const z=-22.337+i*.653,t=i*3.317+s;
    const r=j===0?.34+.042*sin(7*t):.639+.056*sin(t);
    const pit=z< -20.7||z>21.26;
    const y=grade(z)+(j===0?(pit?.031:.218):.525+.128*sin(t*5.98));
    return [s*r,y,z];
  };
  for(let i=0;i<68;i++){
    const a=point(i,0),b=point(i+1,0),c=point(i+1,1),d=point(i,1);
    m.face(a,b,c,d,tint(0xc6ac91,.846+.103*cos(i+s)),14,tile(79,109,175,204));
    if(i%4!==2)lump(m,s*(.46+.071*sin(i)),a[2]+.163,.105,.149,a[1]-.021,.21+.058*sin(i+s),tint(0x8f6e53,1+.117*sin(i*9.1+s)),i,5);
    const t=.723*i+.761*s;
    const z=a[2]+.415;
    const u=s*(1.74+.32*sin(t));
    const y=grade(z)+.67-.54*(Math.abs(u)-1.595);
    if(Math.abs(z)<21.7)lump(m,u,z,.131,.124,y-.099,.127+.133*(1+sin(i*8.67)),tint(i%3?0x896443:0xb08f68,1+.206*cos(t)),i+s,5);
    const edge=s*(4.24+.891*sin(i*2.174+s));
    for(let j=0;j<3;j++){
      const x=edge+s*.166*j,v=z+.111*cos(t+j),b=grade(v)-.051;
      const h=.231+.141*sin(i*6.87+j);
      m.tri([x-.087,b,v],[x+.08,b,v+.031],[x+.143*cos(t),b+h,v+.097],tint(0x857938,.94+.179*sin(i*4.12)));
    }
  }
  for(const z of [-21.43,21.868]){
    for(let j=0;j<7;j++){
      const a=.29*j,b=z+Math.sign(z)*.704*sin(a);
      const x=s*(.284+.556*cos(a)),h=grade(b);
      lump(m,x,b,.337,.381,h-.048,.395+.074*cos(a*4),0x865e41,3.73*j,6);
    }
  }
}

function scrub(m,x,z,y,h,k){
  const p=[x,y+h*.618,z];
  m.beam([x,y-.225,z],p,h*.047,0x625240,5);
  if(m.near)m.rect(x,z,h*.052,h*.052,y+h*.62);
  for(let i=0;i<(m.near?6:2);i++){
    const a=i*2.38+k,r=i===0?0:.264;
    const u=x+h*r*cos(a),v=z+h*r*sin(a);
    const top=y+h*(i===0?.93:.61+.16*sin(a));
    if(m.near)m.beam([x,y+h*.341,z],[u,top,v],h*.026,0x645542,4);
    m.foliage(()=>{
      const q=h*(i===0?.337:.271),c=tint(0x6a813c,1+.153*sin(k+i));
      if(m.near)lump(m,u,v,q,q*.882,top-.714*q,q*1.31,c,a,7);
      else m.ring(u,v,q,q,top-.571*q,q*.36,q*.39,top+.478*q,c,5,c,a);
    });
  }
}

// Incomplete grass at the rims of the worn path. The outer edge and the
// two broad turns pick up the grade of the terrain beneath the excavation.
function kilnPath(m){
  const count=m.near?24:12;
  const pt=(i,k,s)=>{
    const u=i/count,z=-24.184+u*48.368,t=u*83+2.37*s,q=1-Math.min(1,u*19,(1-u)*19);
    const x=[2.027+.14*sin(t+.87),3.941+.206*cos(t),4.238+.196*sin(t),4.73+.211*cos(t)][k];
    const v=z+s*.042*sin(t+1.7*k)+q*.44*Math.sign(z)*(1-k*.48);
    return [s*x,grade(v)+[.053,.048,.043,-.046][k],v];
  };
  for(const s of both)for(let i=0;i<count;i++){
    const a=pt(i,0,s),b=pt(i+1,0,s),c=pt(i+1,1,s),d=pt(i,1,s);
    m.face(a,b,c,d,tint(0xd5c4a6,.975+.031*cos(i)),14,tile(3,102,246,217));
    if(!m.near)continue;
    const e=pt(i+1,2,s),f=pt(i,2,s);
    m.face(d,c,e,f,tint(0xbcad8e,.946+.073*cos(i+s)),14,tile(7,110,230,132));
    m.turf(()=>m.face(f,e,pt(i+1,3,s),pt(i,3,s),tint(0x988c5f,.945+.044*cos(i+s))));
  }
  for(const s of both){
    const n=s<0?0:count;
    const p=(i,k)=>{
      const u=i*.25-1;
      if(!i||i===8){
        const a=pt(n,0,u<0?-1:1);
        if(k)return a;
        const b=pt(n-s,0,u<0?-1:1),t=(24.21-22.12)/(48.368/count);
        return a.map((v,j)=>v+(b[j]-v)*t);
      }
      const x=u*2.108;
      const z=s*(21.917+2.564*k+.069*sin(i+s)+.268*(1-u*u));
      return [x,grade(z)+(k?.059:.046),z];
    };
    for(let i=0;i<8;i++){
      const a=p(i,0),b=p(i+1,0),c=p(i+1,1),d=p(i,1);
      m.face(a,b,c,d,tint(0xd8c8a9,.974+.043*sin(i+s)),14,tile(23+i*27,107,50+i*27,217));
      if(!m.near)continue;
      const rim=q=>{
        const v=q[2]+s*(.228+.11*sin(q[0]*3.2));
        return [q[0],grade(v)-.097,v];
      };
      m.turf(()=>m.face(d,c,rim(c),rim(d),tint(0x968460,.983+.065*sin(i*3+s))));
    }
  }
}

export function pongam(m){
  if(m.near){
    firingBed(m,-22.289,22.236,.97,.94,.031,0x77543a);
    firingBed(m,-20.661,-19.036,.664,.549,.212,0xb69e83);
    m.face([-.517,base(-19.037),-19.037],[.517,base(-19.037),-19.037],
        [.517,base(-19.037)-.171,-19.037],[-.517,base(-19.037)-.171,-19.037],0x755944);
    for(let j=0;j<9;j++){
      const z=-19.073+j*4.255;
      firingBed(m,z,z+4.255,.514,.517,.247,tint(0xf8ead8,.921+.069*sin(j*2.86)));
    }
    firingBed(m,19.191,21.329,.516,.514,.211,0xa69780);
    for(let i=0;i<17;i++){
      const z=19.20-2.25*i;
      for(const s of both)kilnWall(m,s,i,z-2.25,z);
      for(const j of [-1,0,1]){
        if((i*11+j)%13===7)continue;
        course(m,.298*j+.013*cos(i+5*j),z-.13,.169,.107,-.036,.118+.017*sin(i+j),i+j,0x805940);
      }
    }
    flue(m);
    for(const s of both)kilnEarth(m,s);
    for(const s of both){
      wasteBank(m,s);
      for(let j=0;j<10;j++){
        const z=-19.94+j*4.416;
        m.rect(s*1.04,z,2.13,4.431,base(z)+1.14);
      }
    }
    m.rect(0,-22.1,1.143,1.337,base(-22.1)+.474);
    m.rect(0,22.1,1.207,.93,base(22.1)+.624);
  }else{
    firingBed(m,-22,22,.483,.492,.254,0x9e7c52);
    for(const s of both)for(let i=0;i<15;i++){
      const row=a=>{
        const z=-22.4+a*2.99,y=grade(z);
        const top=y+(.89+.092*sin(a+s))*Math.min(1,a,15-a);
        return [[s*.473,y+.193,z],[s*.932,top,z],[s*1.43,top+.056,z],[s*2.42,y-.049,z]];
      };
      const a=row(i),b=row(i+1);
      for(let j=0;j<3;j++)m.face(a[j],a[j+1],b[j+1],b[j],tint(j===0?0x825a41:0xae855c,.94+.073*cos(i+s)));
    }
  }
  // Two worn foot tracks meet beyond the lips. Walkers stand on the same
  // ten metre terrain grid from which the contact surface is derived.
  kilnPath(m);
  for(const [x,z,h,k]of [[-8,-16,6.13,7],[-7.2,6.3,5.94,4],[8.3,-10.4,4.85,3],[8.9,14.56,6.76,8]]){
    scrub(m,x,z,grade(z),h,k);
  }
  if(!m.near)return;
  for(const s of both)for(let i=0;i<23;i++){
    if(sin(i*4+s)<-.46)continue;
    const x=s*(7.29+1.86*cos(2.894*i+s)),z=-23.13+i*2.071+.464*sin(i);
    const r=.932+.411*sin(i*3.71+s);
    for(let j=0;j<3;j++){
      const u=x+s*j*.676,v=z+.371*cos(i+s+j);
      lump(m,u,v,r,.614+.463*r,grade(v)-.249,.421+.413*(1+sin(i*3.716+j)),tint(0x6d733e,1+.15*sin(i+j)),i+s+j);
    }
  }
}


// The west porte cochere straddles a mapped service lane. Its two supports
// sit outside the swept strip. The east veranda opens toward the hillside.
const chalk=0xe5dfd0,stone=0xbeb9ac,shadow=0x61574f,slate=0x3d3e47;
const beamEnd=tile(133,4,250,31),frieze=tile(132,36,250,58),sash=tile(4,4,124,114);
const veranda=.724;
function hip(m,x,z,w,d,y,h,c=slate){
  if(d>w){
    m.frame(x,z,PI*.5,()=>hip(m,0,0,d,w,y,h,c));
    return;
  }
  const A=w*.5,B=d*.5,g=.55;
  const hipLine=t=>A-Math.min(3.44,B*.628)*Math.min(1,t/g);
  const eave=t=>y+h*(.296*t+.704*t*t);
  const tip=t=>Math.min(d*.059,.836)*(1-.76*t);
  const slope=(u,t,s)=>[x+u*hipLine(t),eave(t)+tip(t)*u**6,z+s*B*(1-t)];
  const end=(u,t,s)=>[x+s*hipLine(t),eave(t)+tip(t)*(u**6*(1-t/g)+t/g),z+B*u*(1-t)];
  const down=([x,y,z],h)=>[x,y-h,z];
  const n=m.near?8:4;
  for(const s of both)for(const f of [slope,end]){
    const edge=f===slope?A:B;
    const layers=f===slope?(m.near?[0,.264,g,.791,1]:[0,g,1]):m.near?[0,.264,g]:[0,g];
    const segments=f===slope?n:m.near?6:4;
    for(let i=0;i<segments;i++){
      const l=i*2/segments-1,r=(i+1)*2/segments-1;
      const p=f(l,0,s),q=f(r,0,s);
      const under=([u,a,v])=>[x+(u-x)*.682,y-.714,z+(v-z)*.682];
      m.face(p,q,down(q,.278),down(p,.278),m.near?ivory:chalk,m.near?15:0,beamEnd);
      if(m.near){
        m.face(down(p,.278),down(q,.278),under(q),under(p),0x665749);
        m.beam(p,q,.081,0xe3d9c5);
      }
      for(let j=1;j<layers.length;j++){
        const t=layers[j-1],u=layers[j];
        const tone=tint(c,.96+.148*t+.039*cos(i));
        m.face(f(l,t,s),f(r,t,s),f(r,u,s),f(l,u,s),tone,TEX.tile,
          [[0,0],[edge/segments*.383,0],[edge/segments*.383,.612],[0,.612]]);
      }
    }
    if(f===slope)continue;
    const l=end(-1,g,s),r=end(1,g,s),q=slope(s,1,s);
    m.tri(l,r,q,ivory,m.near?15:0,[uv(132,111),uv(251,111),uv(191.5,66)]);
    if(!m.near)continue;
    m.beam(l,r,.163,0x6a594e);
    for(const p of [r,l]){
      const mid=slope(s,.791,p===r?1:-1);
      m.beam(p,mid,.261,0x48434a);
      m.beam(mid,q,.256,0x4f4849);
      m.beam(down(p,-.13),down(mid,-.13),.083,0xeee5cf);
      m.beam(down(mid,-.13),down(q,-.13),.085,0xe9dfca);
    }
    for(const sign of both){
      const points=[slope(s,0,sign),slope(s,.264,sign),slope(s,g,sign)];
      for(let i=0;i<2;i++)m.beam(points[i],points[i+1],.21,0x535058);
      const p=points[0],r=[p[0]+.17*s,p[1]+.281,p[2]+.094*sign];
      m.beam(p,r,.142,0xe6dbbf);
    }
  }
  const ridge=y+h+tip(1);
  if(!m.near)return;
  const wR=hipLine(1);
  for(let i=0;i<6;i++){
    const pt=k=>{
      const u=k/3-1;
      return [x+wR*u,ridge+.084+.172*u**6,z];
    };
    const p=pt(i),q=pt(i+1);
    m.beam(p,q,.35,0x494449);
    m.beam(down(p,-.153),down(q,-.153),.116,0xe1d9c8);
  }
}

// One pier between adjacent bays. The narrow strips cast daylight shadows
// over the transoms. The drawn mullions retain their pattern at distance.
function frontage(m,x,z,a,w,n,h,levels=2,door=-1){
  m.frame(x,z,a,()=>{
    const upper=levels===3;
    if(upper)levels=2;
    const pitch=w/n,b=levels===1?3.97:4.43,f=h-.628;
    if(!m.near){
      // Each row of the shared glazing pattern is one storey.
      const cols=Math.min(n,8),rows=upper?1:levels;
      panel(m,0,.048,w-.288,upper?4.68:.681,f,0xddd9c7,TEX.office,
        tile(3,3,32*cols-3,32*rows-3));
      return;
    }
    if(!upper)panel(m,0,.064,w,.048,.627,stone,TEX.stone);
    panel(m,0,.066,w,f,h-.051,0xc6baa4,15,frieze);
    for(const [low,depth,height,col]of [
      [.567,.298,.165,0xc6c3ba],[f-.056,.26,.16,0x918676],[h-.411,.382,.115,0xe1d5c2],
      ...(levels===2?[[b-.532,.498,.264,chalk],[b-.31,.293,.249,0xc9c3b4]]:[])
    ])if(!upper||low>4)m.box(0,.041,w+.04+depth*.363,depth,low,low+height,col);
    for(let j=0;j<n;j++){
      const u=(j+.5)*pitch-w*.5,wide=pitch-.412;
      const col=0xfdfaf1;
      for(let i=upper?1:0;i<levels;i++){
        const isDoor=door===j&&!i;
        const y=i?b+.216:isDoor?veranda:.967,t=i?f-.154:levels===2?b-.784:f-.173;
        panel(m,u,.094,wide+.163,y-.085,t+.139,0x655c57);
        panel(m,u,.131,wide,y,t,col,15,sash);
        if(isDoor){
          m.box(u,.091,.124,.271,y-.034,t+.016,chalk);
          for(const s of both)m.beam([u+s*.168,y+.781,.209],[u+s*.168,y+1.184,.209],.047,0xd8b26a);
        }
        m.box(u,.132,wide+.214,.236,y-.105,y+.033,chalk);
      }
      if(j===0)continue;
      const xj=u-pitch*.5;
      m.box(xj,.153,.173,.241,upper?4.62:.696,f+.044,chalk);
      m.box(xj,.223,.271,.263,f-.166,f+.072,0xf0e8d8);
    }
  });
}

function stairs(m,x,z,a,w,n=4){
  m.frame(x,z,a,()=>{
    for(let i=0;i<n;i++){
      const d=.353,r=(i+.5)*d,t=veranda-(i+1)*.148;
      const l=-w*.5,p=r+d*.5,q=r-d*.5,b=i===n-1?-.096:t-.148;
      m.face([l,t,q],[-l,t,q],[-l,t,p],[l,t,p],0xd3ccbd);
      m.face([l,b,p],[-l,b,p],[-l,t,p],[l,t,p],tint(0xbab3a3,.941+.051*sin(7*i)));
      if(m.near)for(const u of [l,-l])m.face([u,-.096,q],[u,t,q],[u,t,p],[u,-.096,p],stone);
      m.tread(0,r,w,d+.003,t);
      if(m.near)m.face([-w*.492,t-.079,r+d*.5+.022],[w*.492,t-.079,r+d*.5+.022],
        [w*.492,t-.033,r+d*.5+.022],[-w*.492,t-.033,r+d*.5+.022],0x8f8878);
    }
    if(!m.near)return;
    for(const s of both){
      const u=(w*.5+.146)*s;
      m.beam([u,veranda+.049,-.04],[u,.156,1.487],.217,0xb6afa4);
      m.rect(u,.71,.269,1.429,veranda+.17);
    }
  });
}

function railing(m,x,z,a,w){
  m.frame(x,z,a,()=>{
    const n=Math.ceil(w/1.32),t=veranda+.851;
    m.box(0,0,w-.036,.212,t-.041,t+.063,chalk);
    m.box(0,0,w,.11,veranda+.073,veranda+.181,0xb9b4a2);
    m.rect(0,0,w+.102,.143,t+.061);
    for(let j=0;j<=n;j++){
      const u=w*(j/n-.5);
      m.box(u,0,.139,.141,veranda-.055,t+.088,0xd6d2c4);
      for(let i=1;j<n&&i<5;i++){
        const v=u+i*w/n*.2;
        m.beam([v,veranda+.161,0],[v,t,0],.059,0xdcd5be);
      }
    }
  });
}

function coveredDrive(m){
  // OSM w1211943953 passes under this canopy. The lane and its approaches
  // are left to the road mesh, including the westbound fork.
  const x=-24.176,z=8.392;
  m.box(x,z,11.36,12.567,4.484,5.21,chalk);
  for(const s of both){
    const v=z+s*5.14;
    m.box(-28.65,v,.538,.683,-.171,4.64,chalk);
    m.rect(-28.65,v,.57,.69,4.614);
    if(!m.near)continue;
    m.box(-28.65,v,.844,.884,-.089,.415,stone);
    m.box(-28.65,v,.762,.724,4.088,4.567,0xd1c6af);
    m.beam([-28.65,3.329,v],[-28.65+s*.05,4.64,v-s*1.384],.251,0xd2c7b1);
    m.beam([-28.65,3.329,v],[-26.98,4.641,v],.263,0xd2c7b1);
  }
  if(m.near){
    m.box(x,z,10.794,11.222,4.399,4.526,0xc8b69b);
    for(let i=-3;i<=3;i++)m.box(x,z+i*1.541,10.627,.153,4.286,4.443,0xb4a58f);
    for(const v of [z-2.41,z+2.41]){
      m.box(x,v,.742,.741,4.144,4.418,0x604d42);
      m.box(x,v,.641,.644,4.076,4.245,0xf4e5bc);
    }
  }
  hip(m,x,z,13.45,15.26,5.272,2.928,0x5d5250);
}


function textile(m,x,z,w,y,h,which){
  const rect=which?tile(132,124,250,250):tile(5,124,123,250);
  m.box(x,z,w+.119,.128,y-.085,y+h+.084,0x61402b);
  panel(m,x,z+.093,w+.022,y-.021,y+h+.021,0xd9bc80);
  panel(m,x,z+.119,w,y,y+h,ivory,15,rect);
  for(const side of both){
    const u=x+side*(w*.5+.051);
    m.beam([u,y-.032,z+.113],[u,y+h+.034,z+.113],.068,0x765239);
  }
}

function hoop(m,x,z,r,k){
  const ring=(a,t)=>[x+r*t*cos(a),1.993+r*t*sin(a),z+.203*r*t*sin(a)];
  const center=[x,1.993,z],wood=0x9e6e40;
  const n=16,u=k?191:64;
  const map=a=>uv(u+52*cos(a),186-51*sin(a));
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n;
    const p=ring(a,1),q=ring(b,1);
    m.tri(p,q,center,ivory,15,[map(a),map(b),uv(u,186)]);
    m.beam(p,q,.051,wood);
  }
  m.box(x,z-.071,.099,.08,1.319,1.928,0x67442b);
  m.box(x,z+.064*r,.082,.09,2.001+r,2.076+r,0xd1a967);
}

function frameRoom(m){
  // A short exhibit bay under the upper floor, inspired by the workroom
  // photographs. Silk panels and frames are original decorative studies.
  m.frame(16.6,6.14,-PI*.5,()=>{
    m.box(0,3.48,11.5,7.543,-.089,veranda,stone,0,1,1,0xd6d0be);
    m.tread(0,3.483,11.49,7.535,veranda);
    stairs(m,0,7.254,0,3.824);
    if(!m.near)return;
    m.box(0,0,11.532,.185,veranda-.045,4.542,0xe3d5bd);
    m.rect(0,0,11.62,.217,4.552);
    // Display frames stand behind the open portals of the veranda.
    for(const s of both){
      const x=s*3.608;
      textile(m,x,.134,1.783,1.665,1.834,s===1);
      m.box(x,.736,2.327,.765,.68,1.338,0x895d40);
      m.box(x,.736,2.442,.866,1.307,1.397,0xb58e60);
      m.rect(x,.741,2.416,.85,1.411);
      const u=x+.419*s;
      hoop(m,u,.827,.468,s===1);
      for(let j=0;j<5;j++){
        const w=x+s*(-.223-.159*j),t=1.578+.052*sin(j+s);
        m.disc(w,.926,.067,1.377,t,[0x45605a,0xa43b32,0xdfaf4a,0xf4dfb4,0x586874][j],7);
        m.disc(w,.926,.031,t-.034,t+.038,0xb48b58,5);
      }
      // A wooden roller frame rests on a trestle, its cloth drooping over
      // the front bar. Rows of stitches follow the fall of the fabric.
      if(s===1){
        const u=x-.116,v=2.222;
        for(const f of both){
          const w=u+f*.776;
          m.beam([w,.689,v-.37],[w,1.461,v+.21],.104,0x97623b);
          m.beam([w,.689,v+.46],[w,1.57,v-.28],.109,0x875635);
          m.beam([w,1.446,v+.49],[w,1.606,v-.48],.085,0x976640);
          const q=v+f*.364,h=1.529-f*.057;
          m.beam([u-.936,h,q],[u+.936,h,q],.099,0xbb834a,7);
        }
        const path=[[-.361,1.637,123],[.321,1.542,196],[.45,1.485,202],[.461,1.273,220],[.512,.937,251]];
        const pt=(j,s)=>[u+s*.669,path[j][1],v+path[j][0]];
        for(let j=1;j<path.length;j++){
          m.face(pt(j-1,-1),pt(j-1,1),pt(j,1),pt(j,-1),ivory,15,
            [uv(4,path[j-1][2]),uv(124,path[j-1][2]),uv(124,path[j][2]),uv(4,path[j][2])]);
        }
        m.rect(u,v,1.827,1.029,1.659);
      }
      railing(m,3.986*s,7.14,0,3.326);
      railing(m,5.596*s,6.481,PI/2,1.149);
      railing(m,5.616*s,4.189,PI/2,2.081);
      for(const v of [2.863,5.543]){
        const u=s*5.475;
        m.rect(u,v,.417,.417,4.74);
        m.box(u,v,.413,.413,.621,4.665,chalk);
        m.box(u,v,.627,.618,.696,1.025,stone);
        m.box(u,v,.6,.61,4.218,4.557,0xded5c6);
      }
    }
    panel(m,0,.117,3.32,veranda,3.541,0x96654a);
    panel(m,0,.148,3.077,veranda,3.485,ivory,15,sash);
    for(const s of both)m.beam([s*.08,1.625,.222],[s*.08,2.236,.222],.058,0xbf8f47);
    for(const x of [-1.524,0,1.524])m.box(x,.228,.053,.101,.748,3.501,0x664331);
    panel(m,0,.114,10.42,3.791,4.073,ivory,15,frieze);
    m.box(0,2.31,11.718,6.482,4.428,4.752,0xaba08c);
    for(let k=-4;k<=4;k++){
      const x=k*1.24;
      m.beam([x,4.419,.08],[x,4.419,5.629],.151,0x806756);
    }
  });
}

function bays(m){
  const front=-PI/2,back=PI/2;
  // Offsets follow the irregular return wings on way 722866213. The
  // photographs only establish two storeys around the recessed centre.
  const block=(l,r,t,b,h,c=chalk)=>{
    const u=(l+r)*.5,v=(t+b)*.5;
    m.box(u,v,r-l,b-t,-.127,h,c);
    m.rect(u,v,r-l,b-t,h);
  };
  block(-18.88,-4.767,-8.18,23.842,8.186);
  block(-23.186,-7.113,-19.591,-6.68,8.367,0xe3ddcd);
  block(-9.943,16.083,-27.915,-13.591,8.062);
  block(-9.356,16.636,-15.115,-6.343,7.962,0xd8d3c4);
  block(12.534,25.082,-19.864,-.327,8.44);
  block(9.351,16.615,-6.584,11.875,8.345);
  block(-5.184,6.098,6.41,27.91,8.289);
  block(5.15,12.517,6.742,11.649,7.85);
  block(12.952,20.375,11.796,16.028,4.171);
  block(13.285,29.221,14.811,26.879,4.42,0xede5d6);
  // Windows above the sample room. A clear floor below is intentional.
  m.box(18.462,5.702,3.893,12.004,4.641,8.384,chalk);
  // Main elevations, including the low single-storey return.
  frontage(m,25.091,-10.124,front,18.985,6,8.439);
  frontage(m,20.427,5.793,front,11.51,4,8.377,3);
  frontage(m,29.234,20.859,front,11.418,4,4.417,1);
  frontage(m,21.284,26.892,0,15.428,5,4.416,1);
  frontage(m,25.163,14.789,PI,7.615,3,4.351,1);
  frontage(m,1.17,-27.942,PI,21.461,7,8.061);
  frontage(m,16.099,-23.77,front,7.721,3,8.061);
  frontage(m,20.62,-19.891,PI,8.414,3,8.433);
  frontage(m,-9.98,-23.874,back,7.49,3,8.052);
  frontage(m,-16.55,-19.609,PI,12.244,4,8.416);
  frontage(m,-23.221,-13.143,back,12.393,4,8.415);
  frontage(m,-18.914,7.718,back,27.554,9,8.182,2,4);
  frontage(m,-12.169,23.876,0,12.89,4,8.176);
  frontage(m,.467,27.922,0,10.813,3,8.27);
  frontage(m,6.122,19.929,front,15.048,5,8.258);
  if(m.near){
    // The long inner windows are visible from high viewpoints.
    frontage(m,2.244,-6.299,0,13.368,5,7.951);
    frontage(m,-4.742,.162,front,12.166,4,8.161);
    frontage(m,2.14,6.386,PI,13.209,5,8.242);
    frontage(m,9.162,.159,back,12.11,4,8.293);
    // Returns on the east terrace and the lane under the front porch.
    // Two short arcades continue the bands of the side elevations.
    frontage(m,22.881,-.271,0,3.995,2,8.397);
    frontage(m,17.993,11.724,PI,2.207,1,4.106,1);
    frontage(m,13.255,21.489,back,10.47,4,4.473,1);
    frontage(m,12.887,13.402,back,2.711,1,4.123,1);
    frontage(m,8.247,11.921,0,4.084,2,7.721);
    frontage(m,-21.039,-6.494,0,3.741,1,8.299);
    frontage(m,-18.916,22.609,back,1.994,1,8.145);
  }
  hip(m,-11.655,7.83,16.129,35.39,8.363,4.788,0x514a48);
  hip(m,-15.21,-13.119,18.781,15.17,8.575,3.871,0x484448);
  hip(m,3.102,-20.843,28.516,16.977,8.283,4.526,0x794e3e);
  hip(m,1.97,-10.794,24.671,11.624,8.221,3.479,0x46424a);
  hip(m,18.87,-10.077,15.127,21.922,8.664,4.62);
  hip(m,14.899,5.906,13.706,14.22,8.561,3.57);
  hip(m,.451,17.146,13.517,23.68,8.447,4.18);
  hip(m,8.618,9.194,8.22,6.988,8.072,2.467);
  hip(m,16.701,14.826,9.704,7.654,4.692,2.823);
  hip(m,21.223,20.893,18.527,14.536,4.512,3.595);
}

export function suye(m){
  bays(m);
  coveredDrive(m);
  frameRoom(m);
  if(!m.near)return;
  // A short flight leads into the open visitor bay. Separate paving
  // panels cast a contact shadow where the grass meets the stone path.
  for(let j=0;j<7;j++)for(const s of both){
    const col=tint(0xb9b5aa,.97+.043*cos(j*s+3*j));
    m.box(25.642+.711*j,6.14+.706*s,.678,1.374,-.041,.061,col,TEX.paving,1,1,0xd2ccbf);
  }
  m.tread(27.763,6.14,4.965,2.811,.061);
  // In the game the landing is open and the upstairs rooms are closed.
  // The turn at each end avoids the service roads.
  for(const [x,z,w,d]of [
    [25.449,-10.336,1.126,19.807],[16.767,-23.493,1.431,9.471],
    [3.066,-28.411,27.219,1.13],[22.327,27.243,16.347,.984],
    [30.051,21.344,1.424,14.096],[.509,28.509,12.01,1.258],
    [-12.076,24.353,13.86,1.138],[-19.243,7.447,.788,28.484]
  ]){
    m.box(x,z,w,d,-.181,.081,0xbcb7ad);
    m.tread(x,z,w,d,.081);
  }
  for(const [x,z,h]of [
    [-11.65,-26.517,3.734],[-13.979,-26.449,2.86],[36.147,23.03,5.183],
    [37.841,21.455,4.61],[30.557,-21.084,3.44],[-37.525,-4.717,4.517]
  ]){
    cypress(m,x,z,0,h,.868,x);
  }
  // Irregular tree groups and clipped hedges leave sight lines to the
  // occupied road, the through portico and the visitors' crossing.
  for(const [x,z,h]of [[38.32,24.703,7.47],[40.436,19.707,6.376],[31.061,-13.76,3.693],
    [-40.754,-4.196,7.08],[-30.853,-20.204,5.58]]){
    scrub(m,x,z,0,h,x*2.42);
  }
  for(const [x,z,n,dx,dz]of [[26.271,-7.23,6,0,-1.21],[26.516,-16.68,3,.078,-1.34],
    [30.885,17.627,5,.03,1.173],[-32.735,-16.377,8,.196,-1.26],[-31.51,16.763,5,-1.36,.197],
    [7.427,16.345,5,.065,1.362],[35.582,18.521,4,1.236,-.294]]){
    for(let i=0;i<n;i++){
      const u=x+i*dx+.054*cos(i*z),v=z+i*dz+.04*sin(i*x),r=.614+.107*cos(i+z);
      const h=.58+.16*cos(i*3.18-z);
      lump(m,u,v,r+.093,r,-.091,h,tint(0x52673c,1+.106*cos(i*54.16)),i+z);
      m.foliage(()=>lump(m,u-.11,v+.043,r,r,.126,h*.789,tint(0x6b873d,1+.123*sin(i+z)),i+u));
    }
  }
}
