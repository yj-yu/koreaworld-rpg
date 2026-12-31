import { sides, lathe, iron, deep, moss, glint, nickel, green, light, amber, ink, rust, tyre } from './north-manpo-parts.js';
import { rod } from './north-moorings.js';

function headlamp(k,z){
  // Dark outer recess, projecting chrome lip, reflector and glass.
  const x=3.335,y=1.021;
  lathe(k,x,y,z,[[-.038,0,ink],[-.038,.128,tyre],[.011,.126,iron],
    [.025,.112,nickel],[.029,.102,glint],[.017,.093]],16,true);
  for(let i=0;i<16;i++){
    const at=j=>[x+.018,y+.093*Math.cos(j*Math.PI/8),z+.093*Math.sin(j*Math.PI/8)];
    k.face(at(i),at(i+1),[x+.043,y,z],null,i>=4&&i<12?0xd5d6c7:0xfffbe4);
  }
}

function bonnet(k){
  const outline=[
    [-.668,1.259],[-.658,1.579],[-.608,1.638],[-.478,1.657],
    [0,1.687],[.478,1.657],[.608,1.638],[.658,1.579],[.668,1.259]
  ];
  const p=(i,f)=>{
    const [z,y]=outline[i];return f?[3.29,y,z]:[1.829,y+.093,z*1.042];
  };
  for(let i=1;i<outline.length;i++){
    k.face(p(i-1,0),p(i,0),p(i,1),p(i-1,1),i===2||i===7?light:green);
    k.face(p(i-1,1),p(i,1),[3.29,1.269,0],null,green);
  }
  k.box(2.534,1.153,0,1.472,.284,1.321,moss);
  rod(k,[1.86,1.787,0],[3.26,1.694,0],.008,light);
  for(const s of sides){
    for(let i=0;i<11;i++){
      const x=2.024+.047*i,z=.693-.00091*i;
      rod(k,[x,1.316,s*z],[x-.019,1.573,s*(z-.012)],.009,deep);
    }
    k.box(2.998,1.417,s*.671,.138,.056,.016,ink);
    k.box(2.997,1.421,s*.68,.096,.015,.007,glint);
    k.box(3.123,1.153,s*.887,.39,.197,.576,green);
  }
}

export function* nose(k){
  bonnet(k);
  const {box}=k;
  box(3.3,1.157,0,.039,.607,1.284,tyre);
  for(let i=0;i<15;i++)box(3.328,.907+.037*i,0,.028,.015,1.201,deep);
  for(let j=0;j<3;j++){
    box(3.353, .851+j*.318,0,.068,.069,1.292,moss);
    box(3.396, .857+j*.318,0,.019,.042,1.265,j===0?iron:nickel);
  }
  box(3.411,1.165,0,.021,.155,.171,green);
  for(const s of sides){
    box(3.35,1.157,.64*s,.059,.676,.061,green);
    box(3.206,1.003,s*.937,.216,.423,.56,deep);
    box(3.316,1.026,s*.936,.04,.29,.532,ink);
    headlamp(k,.808*s);headlamp(k,1.062*s);
    box(3.333,1.211,s*1.082,.047,.063,.169,amber);
    box(3.154,1.316,s*1.101,.144,.026,.062,amber);
    box(3.37,.624,.609*s,.153,.16,.096,ink);
    rod(k,[3.373,.772,s*.814],[3.457,.483,s*.937],.022,iron);
    yield;
  }
  box(3.449,.699,0,.179,.178,2.442,ink);
  box(3.541,.776,0,.029,.038,2.456,iron);
  box(3.541,.613,0,.027,.025,2.456,deep);
  for(const s of sides){
    box(3.546,.703,s*.973,.031,.041,.297,s<0?rust:glint);
    for(const z of [.472,.59])box(3.548,.71,s*z,.041,.029,.029,iron);
  }
  box(3.553,.691,0,.033,.174,.467,iron);
  box(3.572,.689,0,.01,.141,.429,0x276487);
}
