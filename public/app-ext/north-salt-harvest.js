// Kwangryangman. Workers in the pans are local scenery, independent of
// pedestrian schedules, town populations and transport in either region.
import {footprint,workshop} from './north-display-kit.js';
import {bed,water,line} from './north-salt-bed.js';
import {rod,ring} from './north-moorings.js';
import {bicycle} from './north-parked-bike.js';

const {sin,cos,abs,PI,hypot,floor}=Math;
const salt=0xfffdf6,snow=0xebeff3,cream=0xe5dac2,flax=0xc6a369;
const tan=0x966744,timber=0x744a32,brown=0x54331c,iron=0x5a6261;
const black=0x282726,teal=0x30554b,rust=0xa94929,ochre=0xd78721;
const sides=[-1,1],bank=2.186;
const fabric=[11,7,130,49],wood=[155,7,110,49],grains=[282,7,151,49];
const aprons=[[-71.693,-91.229,15.66,7.689,2.928],[-23.37,-104.164,13.64,8.303,2.416]];

// Coarse weave for sacks, crystals and the wet timber of the cart.
function sheet(T){
  const data=new Uint8Array(512*64*4).fill(255);
  let seed=204;
  for(const [x,y,w,h] of [fabric,wood,grains]){
    for(let j=-6;j<h+6;j++)for(let i=-6;i<w+6;i++){
      seed=Math.imul(1664525,seed)+1013904223>>>0;
      const u=(i+w)%w,v=(j+h)%h;
      const k=4*((63-j-y)*512+i+x);
      let g=seed/4294967296-.5;
      if(x===fabric[0]){
        const seam=abs(u-w*.284);
        const a=seam<1.4||abs(seam-57)<1.4;
        g=221+29*g+(v%2?6:-9)+(u%2?-8:4);
        if(a){
          data[k]=76;data[k+1]=119;data[k+2]=139;
          continue;
        }
      }else if(x===wood[0]){
        g=218+39*g+16*sin(v*1.41+cos(u*.115))+(v%8<1?-25:0);
      }else g=229+48*g+9*sin(u*.32+v*.56);
      data[k]=data[k+1]=data[k+2]=Math.min(255,g);
    }
  }
  const map=new T.DataTexture(data,512,64);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.anisotropy=4;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;return map;
}

// Horizontal rings around a vertical axis. The centre of the relief
// changes with every layer, so split each side along its diagonal.
function rings(kit,rows,n=8){
  let prev;
  for(const [u,y,v,w,d,col] of rows){
    const row=[];
    for(let i=0;i<n;i++){
      const a=-i*PI*2/n;
      row.push([u+w*cos(a),y,v+d*sin(a)]);
    }
    if(prev)for(let i=0;i<n;i++){
      const j=(i+1)%n;
      kit.face(prev[i],prev[j],row[j],null,col,null,.849);
      kit.face(prev[i],row[j],row[i],null,col,null,.849);
    }
    prev=row;
  }
  const [u,y,v,,,col]=rows.at(-1);
  for(let j=0;j<n;j++)kit.face([u,y,v],prev[j],prev[(j+1)%n],null,col);
}

// Align each sleeve with its arm. Use a reference axis away from
// the joint direction so the cuff never twists between the two poses.
function sleeve(kit,a,b,r,along,shirt,trim){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const d=hypot(dx,dy,dz),h=along?hypot(dx,dz):hypot(dy,dz);
  const u=along?dz/h:0,v=along?0:dz/h,w=along?-dx/h:-dy/h;
  const i=(dy*w-dz*v)/d,j=(dz*u-dx*w)/d,k=(dx*v-dy*u)/d;
  function mark(m,n){
    const t=[-.064,.093,.799,1.09][n],rho=[.764,1.06,.923,.826][n]*r;
    const p=rho*cos(m*PI/3),q=rho*sin(m*PI/3);
    return [a[0]+t*dx+u*p+i*q,a[1]+t*dy+v*p+j*q,a[2]+t*dz+w*p+k*q];
  }
  for(let m=0;m<6;m++){
    for(let n=0;n<3;n++)kit.face(mark(m,n),mark(m+1,n),mark(m+1,n+1),mark(m,n+1),
      n===2?trim:shirt,null,.843);
    kit.face(a,mark(m+1,0),mark(m,0),null,shirt);
  }
}

// Intersection of two spheres in a plane through shoulder, elbow
// and grip. Bend the upper arms outwards and down at a fixed length.
function arm(kit,a,b,side,shirt,glove){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
  const d=hypot(dx,dy,dz),along=.5*(1+(.323**2-.306**2)/(d*d));
  const t=(.55*side*dz-dy-.36*dx)/(d*d);
  const q=-.36-t*dx,r=-1-t*dy,w=.55*side-t*dz;
  const n=Math.sqrt(.323**2-(along*d)**2)/hypot(q,r,w);
  const elbow=[x+along*dx+n*q,y+along*dy+n*r,z+along*dz+n*w];
  const p=k=>elbow.map((v,j)=>v+(b[j]-v)*k);
  sleeve(kit,a,elbow,.082,false,shirt,shirt);
  sleeve(kit,elbow,p(.887),.069,true,shirt,glove);
  const [u,h,v]=b;
  rings(kit,[[u,h-.05,v,.042,.037],[u,h-.021,v,.059,.055,glove],
    [u-.008,h+.047,v,.055,.044,glove],[u-.024,h+.058,v,.036,.028,glove]],7);
  kit.box(u+.032,h+.029,v-side*.033,.061,.035,.042,glove);
}

// Loose crystals travel just ahead of the rake, low enough for the
// water to hide the edge as the blade rises for the return stroke.
function crystals(kit,x,lift){
  function edge(j,k){
    const z=(j-9)*.157;
    const h=(.106-.048*z*z+.015*sin(j*2.177))*(1-lift*9.64);
    const a=[.01,.108+.02*cos(j*3.84),.272+.091*sin(j)][k];
    return [x+a,water-bed+(k===1?h:-.014),z];
  }
  for(let j=0;j<18;j++)for(let k=0;k<2;k++){
    const a=edge(j,k),b=edge(j+1,k),c=edge(j+1,k+1),d=edge(j,k+1);
    kit.face(a,b,c,null,snow,grains,.79);
    kit.face(a,c,d,null,salt,grains,.879);
  }
  for(let j=0;j<17;j++){
    const p=[x+.341+.14*sin(j*3.52),water-bed+.013-lift*.273,(j-8)*.166];
    const r=.027+.013*cos(j*2.51);
    kit.face(p,[p[0]-.023,p[1]-.018,p[2]+r],[p[0]+.068,p[1]-.012,p[2]-.062],null,salt);
  }
}

// Local +x points to the blade. The soles on the pan bottom stay
// fixed. Two grips and both diagonal stays share the same handle.
function rake(kit,i,p,lift){
  const {box}=kit;
  const trousers=[0x756a54,0x827366,0x606b77][i],jacket=[0xa39870,0xcc5b42,0xc0d6da][i];
  const cap=i===0?0x5a7281:i===1?0xe7ce92:0x548274;
  const seam=[0x625e47,0x983f27,0x8da2a2][i],skin=[0xe0a47e,0xd8996b,0xd89d79][i];
  const glove=i===0?cream:i===1?0x833c21:ochre;
  const hip=-.043+.081*p;
  for(const s of sides){
    const k=.178*s,z=.147*s;
    rings(kit,[[k+.058,.002,z,.16,.077],
      [k+.061,.046,z,.16,.079,black],[k+.062,.112,z,.144,.077,0x252f32],
      [k+.019,.165,z,.075,.073,black],[k+.048,.381,z,.093,.081,0x343839],
      [k+.048,.424,z,.098,.086,black],[k+.048,.441,z,.1,.085,tan],
      [k+.049,.46,z,.078,.078,black]],8);
    const knee=k*.81+.082+p*.037;
    rings(kit,[[k+.042,.426,z,.068,.067],[k+.052,.476,z,.089,.092,trousers],
      [knee,.563,z,.084,.086,trousers],[hip*.65+k*.341,.744,z*.849,.117,.091,trousers],
      [hip,.904,.68*z,.117,.096,trousers]],7);
  }
  const lean=.042+.188*p,y=1.346-.077*p;
  rings(kit,[[hip,.816,0,.139,.181],[hip,.867,0,.17,.209,trousers],
    [hip,.881,0,.174,.215,seam],[hip+.009,.929,0,.167,.201,jacket],
    [lean*.721,1.143,0,.151,.186,jacket],[lean,y,0,.14,.22,jacket],
    [lean+.025,y+.049,0,.126,.181,jacket],[lean+.034,y+.075,0,.093,.113,seam]]);
  const head=lean+.117+.037*p;
  rings(kit,[[head-.091,y+.03,0,.07,.076],[head-.033,y+.112,0,.078,.084,skin],
    [head+.036,y+.103,0,.078,.072,skin],[head+.028,y+.168,0,.11,.103,skin],
    [head+.007,y+.232,0,.109,.098,skin],[head-.016,y+.251,0,.105,.092,black]],9);
  for(const s of sides){
    // The brim shades the brow. Follow the curve of the cheek
    // with a sliver of reflected light under each eyelid.
    const eye=(h,d,u)=>[head+.134-d*.32+u,y+h,s*d];
    kit.face(eye(.171,.017,0),eye(.178,.039,0),eye(.171,.058,-.002),null,0xf3d6b2);
    kit.face(eye(.171,.017,0),eye(.167,.039,0),eye(.171,.058,-.002),null,0xeec29b);
    kit.face(eye(.175,.03,.002),eye(.175,.045,.002),eye(.166,.043,.002),eye(.166,.032,.002),black);
    rod(kit,eye(.19,.022,-.002),eye(.187,.058,-.003),.0035,brown);
    box(head-.04,y+.212,s*.077,.044,.042,.033,black);
    rod(kit,[lean-.006,y+.06,s*.109],[lean+.134,y+.003,s*.043],.017,seam);
    box(head+.017,y+.178,s*.098,.049,.06,.022,skin);
    const hem=(z,q)=>[lean*(1-q*.978)+.147-.23*z,y-q,s*z];
    kit.face(hem(.027,.128),hem(.118,.128),hem(.118,.033),hem(.027,.033),jacket,null,.77);
    kit.face(hem(.027,.033),hem(.118,.033),hem(.071,.059),null,seam);
    box(lean*.951+.14,y-.05,s*.067,.011,.013,.01,cream);
    rod(kit,[lean+.004,y+.052,s*.145],[lean+.017,y+.036,s*.19],.009,seam);
  }
  const tip=[head+.152,y+.15,0];
  for(const s of sides){
    const cheek=[head+.131,y+.146,s*.016];
    kit.face([head+.132,y+.18,0],tip,cheek,null,skin);
    kit.face([head+.126,y+.14,0],tip,cheek,null,0xb47557);
    rod(kit,[head+.126,y+.124,0],[head+.121,y+.126,s*.024],.003,0x7e4637);
  }
  for(const q of [.114,.22,.324])box(lean*(1-q*2)+.143,y-q,0,.013,.013,.015,cream);
  if(i===1){
    rings(kit,[[head,y+.219,0,.229,.214],[head,y+.248,0,.222,.216,flax],
      [head-.003,y+.277,0,.134,.118,timber],[head+.001,y+.301,0,.133,.118,0x82452c],
      [head-.009,y+.347,0,.115,.103,cap],
      [head-.046,y+.363,0,.077,.071,cap]],12);
  }else{
    box(head+.145,y+.221,0,.14,.017,.207,cap);
    box(head+.145,y+.214,0,.142,.006,.211,0x434c4e);
    rings(kit,[[head,y+.219,0,.114,.108],[head,y+.247,0,.129,.12,cap],
      [head,y+.258,0,.13,.12,0x899688],
      [head-.02,y+.342,0,.123,.11,cap],[head-.039,y+.364,0,.083,.076,cap]],10);
  }
  const height=water-bed+.023+lift,blade=1.859+.281*p;
  const shaft=t=>[blade-1.62*t,height+1.033*t,0];
  arm(kit,[lean-.024,y-.026,-.187],shaft(.982),-1,jacket,glove);
  arm(kit,[lean+.059,y-.026,.187],shaft(.816),1,jacket,glove);
  crystals(kit,blade,lift);
  box(blade,height,0,.066,.144,2.926,tan,wood);
  box(blade+.017,height-.057,0,.068,.044,2.947,brown);
  rod(kit,shaft(-.017),shaft(1.013),.022,timber);
  for(const k of sides){
    rod(kit,shaft(.317),[blade,height,k*1.019],.018,timber);
    box(blade-.006,height,k*1.028,.085,.151,.043,iron);
  }
}

const crew=[[-56.237,-89.463,-43],[-33.576,-85.931,-84],[-8.94,-108.446,44]];

// Generate the same rings in three poses. The two displacements vary
// reach and lift independently. The waterline, feet and pan stay put.
function* stroke(T,c,s,angle){
  function pose(reach,lift){
    const kit=workshop(T,64,[474,26,0,0]);
    for(const [i,[u,v,d]] of crew.entries()){
      kit.place(c*u-s*v,bed,c*v+s*u,angle+d);
      rake(kit,i,i===1?1-reach:reach,i===1? .061-lift:lift);
    }
    return kit.finish();
  }
  const g=pose(0,0),base=g.attributes.position.array;
  yield;
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[];
  for(const [p,t]of [[1,0],[0,.061]]){
    const other=pose(p,t);
    const delta=other.attributes.position;
    for(let j=0;j<base.length;j++)delta.array[j]-=base[j];
    g.morphAttributes.position.push(delta);
    other.dispose();
    yield;
  }
  g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}

// The larger white masses on the two sides of the loading lane are
// interpreted as loose stock. Leave a shelf between salt and water.
function stack(kit,u,v,w,d,h,bound){
  const {box}=kit,y=2.245;
  box(u,1.994,v,w,.502,d,0x837469,wood);
  for(const side of sides){
    const count=Math.ceil(w/1.399);
    const z=v+side*(d*.5-.107);
    for(let i=0;i<count;i++){
      const x=u+((i+.5)/count-.5)*w;
      const col=i%4===1?0xad9688:0x9f8774;
      box(x,y-.026+.012*cos(i),z,w/count-.019,.181,.234,col);
      if((z-line)*side>0)box(x,1.984,z+side*.156,.096,.648,.114,timber);
    }
  }
  const n=44;
  function point(i,j){
    const t=i*PI*2/n,r=sin(3*t+u),p=cos(9*t+v),q=sin(13*t);
    const a=cos(t),b=sin(t);
    // Flatten the sides into four roughly straight runs.
    const f=Math.pow(a**6+b**6,-1/6);
    const l=[.441,.416,.39,.302,.206,.166][j];
    const m=[.421,.404,.372,.281,.163,.083][j];
    const k=[-.01,.058,.199,.593,.917,1][j];
    const bulge=1+.021*q+.022*p+.027*r;
    const x=u+w*l*f*a*bulge-.813*k;
    const z=v+d*m*f*b*bulge+.18*k;
    const cut=cos(t+v*.405);
    const top=k*(1+.016*p+.029*r+.047*cut)+.009*q;
    return [x,y+(j?h*top:-.022),z];
  }
  for(let i=0;i<n;i++){
    for(let j=0;j<5;j++){
      const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),e=point(i,j+1);
      const tint=j<1?cream:j===1||i%9===5?snow:salt;
      kit.face(b,a,e,null,tint,grains,j? .963:.84);
      kit.face(b,e,c,null,tint,grains,j? .984:.891);
    }
    kit.face(point(i+1,5),point(i,5),[u-.989,y+h*1.022,v+.103],null,salt,grains);
  }
  for(let j=0;j<55;j++){
    const a=2*PI*j/55;
    const x=cos(a),z=sin(a),r=(x**6+z**6)**(-1/6);
    const p=u+w*(.433+.026*sin(13*a))*r*x;
    const q=v+d*(.414+.033*cos(8*a))*r*z,t=.19+.09*cos(5*a);
    rings(kit,[[p,y-.032,q,t,t*.807],[p+.043,y+t*.476,q,t*.479,t*.421,snow]],5);
  }
  bound(u,v,w,d,h+.622);
}

function sack(kit,x,y,z,i){
  const {box}=kit;
  const a=.011*sin(i*9.83);
  const col=i%4===1?0xe3d1ac:salt;
  const n=10;
  // Gussets pull out at the two ends of a filled sack.
  function point(j,k){
    const u=[-.374,-.303,-.048,.279,.351][j],r=[.272,.901,1,.931,.286][j];
    const t=k*PI*2/n;
    return [x+u+.022*cos(t),y+.115+r*.109*sin(t)+a,z+.211*cos(t)+.013*sin(j+i)];
  }
  for(let j=0;j<4;j++)for(let k=0;k<n;k++){
    const a=point(j,k),b=point(j,k+1),c=point(j+1,k+1),d=point(j+1,k);
    if(j===1||j===2)kit.face(a,b,c,d,col,fabric,.934);
    else{
      kit.face(a,b,c,null,col,null,.934);
      kit.face(c,d,a,null,col,null,.934);
    }
  }
  for(const k of sides)box(x+.354*k,y+.109,z,.061,.075,.429,cream);
}

// Two-wheeled handcart. Slatted sides, three pairs of removable stakes,
// eight spokes per wheel and the short folding leg below the handles.
function cart(kit,x,z,bound){
  const {box}=kit;
  const y=2.217;
  box(x,y-.272,z,4.83,.426,2.924,0x82715e,wood);
  for(let j=-8;j<=8;j++){
    const u=x+.284*j;
    box(u,y-.057,z,.277,.114,2.963,j%3===2?0x926955:0x946e50,wood);
    for(const k of sides)box(u,y+.002,z+1.224*k,.026,.012,.024,iron);
  }
  for(let j=-3;j<=3;j++)box(x+.672*j,y-.028,z-1.438,.647,.154,.174,iron);
  for(const k of sides){
    const a=z+k*.713;
    ring(kit,x,y+.418,a,.381,.038);
    for(let j=0;j<12;j++){
      const edge=t=>[x+.357*cos(t),y+.418+.357*sin(t),a];
      const t=j*PI/6;
      rod(kit,edge(t),edge(t+PI/6),.012,tan);
      if(j%3!==2)rod(kit,[x,y+.418,a],edge(t),.009,iron);
    }
    box(x,y+.418,a,.128,.12,.213,rust);
    box(x,y+.418,a+.116*k,.073,.067,.039,iron);
    const b=z+k*.549;
    for(let j=0;j<3;j++){
      box(x,y+.752+j*.136,b,1.541,.12,.054,j===2?tan:timber,wood);
      const post=x-.706+j*.706;
      box(post,y+.86,b+.027*k,.064,.682,.062,brown);
      for(const q of sides)box(post,y+.887+.133*q,b+.062*k,.023,.026,.019,iron);
    }
    rod(kit,[x-.704,y+.517,b],[x+2.168,y+.741,b],.041,timber);
    rod(kit,[x+1.974,y+.724,b],[x+2.201,y+.741,b],.044,brown);
    rod(kit,[x+1.218,y+.652,b],[x+1.081,y,b],.033,iron);
    for(let j=0;j<4;j++)box(x+k*.739,y+.742+.124*j,z,.067,.109,1.122,tan,wood);
  }
  box(x,y+.422,z,.074,.076,1.624,iron);
  for(let j=0;j<6;j++)box(x,y+.63,z-.445+.178*j,1.577,.083,.163,tan,wood);
  for(let j=0;j<7;j++){
    const k=j%4;
    const d=j<4?0:.199;
    sack(kit,x+(k%2-.5)*.701,y+.664+d,z+(k<2?-.239:.239),j);
  }
  for(let j=0;j<5;j++)
    sack(kit,x-1.645+.058*cos(j*4),y+.201*floor(j/2),z+(j===4? .003:j%2? .222:-.228),j+4);
  for(let j=0;j<41;j++){
    const r=.018+.016*sin(j*2.63);
    const u=x-1.472+.634*cos(j*8.74),v=z+.733+.111*sin(j*9.3);
    rings(kit,[[u,y-.003,v,r,r],[u,y+r,v,.356*r,.366*r,snow]],4);
  }
  bound(x,z,4.83,2.924,1.724);
}

export function createScenery({T,scene,sites:[origin],collider}){
  const {x,z,angle}=origin,a=angle*PI/180,c=cos(a),s=sin(a);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const bounds=[],people=[];
  let goods,team,gone=false,day,season,working=true;
  const point=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v,angle,y:bed});
  const block=(u,v,w,d,h)=>bounds.push(footprint(point(u,v),w*.5,-d*.5,d*.5,h));
  function watch(pos,read,hour,ms=performance.now()){
    if(!team)return;
    const now=Date.now(),today=floor((now+32400000)/86400000);
    if(read&&(read!==season||day!==today)){
      day=today;season=read;
      working=read(now,38.818,bed).k!=='bare';
    }
    const time=hour??globalThis.__game?.clockH?.()??12;
    const active=working&&time>=6&&time<19;
    if(active!==team.visible){
      team.visible=active;
      if(active)collider?.addExtra(people);
      else collider?.removeExtra(people);
    }
    if(!active)return;
    const dx=pos.x-x,dz=pos.z-z;
    const near=abs(dx*c+dz*s+31)<93&&abs(dz*c-dx*s+96)<77;
    const moving=near&&!still?.matches;
    const t=ms*.001781;
    const weights=team.morphTargetInfluences;
    weights[0]=moving? .5-.5*cos(t):.5;
    weights[1]=moving? .5+.5*sin(t):0;
  }
  function* build(){
    const kit=workshop(T,64,[474,26,0,0]);
    kit.place(0,0,0,angle);
    for(const plot of aprons){
      stack(kit,...plot,block);
      yield;
    }
    cart(kit,-33.71,-101.622,block);
    yield;
    bicycle(kit,()=>bank,-48.97,line+2.437,teal);
    block(-48.97,line+2.437,1.828,.483,1.615);
    for(const [u,v]of crew)people.push(footprint(point(u,v),.281,-.239,.239,1.673));
    yield;
    const workers=yield* stroke(T,c,s,angle);
    // Retain the woven texture and shaded faces against white salt
    // in the midday sun. The scene lights still determine brightness.
    const mat=new T.MeshLambertMaterial({vertexColors:true,map:sheet(T),side:T.DoubleSide,toneMapped:false});
    function place(geo,name){
      const m=new T.Mesh(geo,mat);
      m.position.set(x,0,z);m.name=name;m.receiveShadow=true;m.castShadow=true;
      m.updateMatrix();m.matrixAutoUpdate=false;
      scene.add(m);return m;
    }
    goods=place(kit.finish(),'KP Salt stores');
    team=place(workers,'KP Salt harvest');
    collider?.addExtra(bounds);collider?.addExtra(people);
  }
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* synchronous source viewer */ }
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!goods){job.return();return;}
    collider?.removeExtra(bounds);
    if(team.visible)collider?.removeExtra(people);
    for(const m of [goods,team]){
      scene.remove(m);
      globalThis.__koopRest?.discard(m.geometry);
      m.geometry.dispose();
    }
    goods.material.map.dispose();goods.material.dispose();
    goods=team=null;
  }};
}
