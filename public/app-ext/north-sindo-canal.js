// The water follows OSM way 1053030190. The head of the race is
// staged below the mapped crossing. Shape and fittings are estimates.
import {rod} from './north-moorings.js';
import {chalk,water,mud,road,foam,random} from './north-sindo-paint.js';

const {PI,sin,cos,hypot}=Math;
const rail=0xeae6dd,post=0xe2dcd2,stone=0xbbbdb7,iron=0x465255;
const indigo=0x3b6366,stain=0x9da08b;
const course=[
  [-.294,-7.435,2.916],[-.48,-11.04,2.887],[-.82,-17,2.99],
  [-1.115,-21.148,3.53],[-.566,-27.505,3.92],[.095,-32.162,3.876],
  [1.313,-36.475,3.979],[2.858,-40.286,4.125],[5.459,-44.478,4.51],
  [9.118,-48.462,4.798],[15.019,-52.067,4.683],[22.297,-55.447,4.69],
  [30.678,-59.109,4.584],[41.506,-63.539,4.856],[53.416,-65.1,4.896],
  [65.96,-66.513,5.061],[80.117,-67.851,5.176],[91.786,-68.96,5.233],
  [101.86,-71.016,5.199],
];

function* stream(kit,ground){
  const rnd=random(1053030190);
  const rows=course.map(([x,z,w],i)=>{
    const [a,b]=course[i?i-1:0],[u,v]=course[i<course.length-1?i+1:i];
    const l=hypot(u-a,v-b);
    return [x,z,w,(b-v)/l,(u-a)/l];
  });
  let prior;
  for(let i=1;i<rows.length;i++){
    const start=rows[i-1],end=rows[i],n=i<4?6:4;
    for(let j=i>1?1:0;j<=n;j++){
      const [x,z,w,c,s]=start.map((a,k)=>a+(end[k]-a)*j/n);
      const at=(u,y)=>[x+u*c,y,z+u*s];
      const bed=u=>ground(x+u*c,z+u*s);
      const h=i<4?Math.max(-.097,bed(-w)+.047,bed(0)+.057,bed(w)+.047):-.097;
      const row=[at(-w,h),at(w,h)];
      if(prior){
        const q=prior.water;
        kit.face(q[0],q[1],row[1],row[0],i<4?0xbcd5d9:0xc7d6bf,water);
        if(i<4&&j%2===0){
          const r=p=>[p[0],p[1]+.011,p[2]];
          kit.face(...[q[0],q[1],row[1],row[0]].map(r),0xeffff6,foam);
        }
      }
      const banks=[];
      for(const k of [-1,1]){
        const top=w+.38+.113*rnd();
        const crown=Math.max(h+.23,bed(k*top)+.196);
        const edge=[at(k*(w-.051),h-.047),at(k*top,crown),
          at(k*(w+1.236),bed(k*(w+1.236))-.065)];
        if(prior){
          const a=prior.banks[banks.length];
          for(let b=0;b<2;b++){
            const col=i<4?(b?stone:stain):(b?0xadb285:0xc4bf92);
            kit.face(a[b],edge[b],edge[b+1],a[b+1],col,i<4?chalk:mud,.863);
          }
        }
        banks.push(edge);
      }
      prior={water:row,banks};
    }
    yield;
  }
}

function* bridge(kit,block){
  // The existing worker extrudes the bridge and approach roads. Follow
  // its span and grade. Keep both rails outside the 5.6 m carriageway.
  const h=x=>1.866+.0204*x;
  const {box,face}=kit;
  for(let i=0;i<9;i++){
    const a=-5.979+1.33*i,b=a+1.33;
    const p=(x,v)=>[x,h(x)+.018,v];
    for(const z of [-2.714,-1.338,.038,1.414])
      face(p(a,z+1.376),p(b,z+1.376),p(b,z),p(a,z),0xded9d0,road);
  }
  for(const k of [-1,1]){
    const v=.034+k*3.036;
    block(0,v,5.97,.191,1.259);
    // A poured toe with expansion seams and a gap under the handrail.
    for(let i=0;i<6;i++){
      const u=-4.982+i*1.992,y=h(u);
      box(u,y-.094,v,1.987,.502,.491,stone,chalk);
      box(u,y+.164,v,1.99,.112,.459,post,chalk);
      box(u,y+.224,v,1.992,.047,.476,rail);
      box(u,y-.228,v+k*.241,1.977,.143,.035,stain,chalk);
      const t=(x,y,z)=>[x,h(x)+y,v+z];
      const a=u-.999,b=u+.999,r=.132;
      for(const d of [-r,r])
        face(t(a,.892,d),t(b,.892,d),t(b,1.132,d),t(a,1.132,d),rail,chalk,.815);
      for(const f of [.892,1.132])
        face(t(a,f,r),t(b,f,r),t(b,f,-r),t(a,f,-r),f>1?0xefe7da:0xb6b4ad,chalk);
    }
    for(let i=0;i<=6;i++){
      const x=-5.976+1.992*i,y=h(x),end=i===0||i===6;
      box(x,y+.283,v,.292,.151,.299,post,chalk);
      box(x,y+.617,v,end ? .294:.216,.763,end ? .31:.239,post,chalk);
      box(x,y+.849,v,.253,.107,.262,stone,chalk);
      if(end){
        box(x,y+1.017,v,.339,.318,.319,rail,chalk);
        box(x,y+1.182,v,.381,.063,.357,post);
      }
    }
    yield;
  }
}

function regulator(kit,ground,block){
  // Grating between the bridge face and the regulator. Each
  // shallow step rests on the watercourse's shoulder.
  const roll=(x,z,y)=>[x,ground(x,z)+y,z];
  for(let j=0;j<8;j++){
    const v=-3.219-j*.462;
    for(let i=0;i<4;i++){
      const a=-3.022+i*1.446-j*.028,b=a+1.44;
      kit.face(roll(a,v,.063),roll(b,v,.063),roll(b-.028,v-.458,.063),
        roll(a-.028,v-.458,.063),0x9c998f,chalk);
    }
    for(const k of [-1,1]){
      const x=-.091-j*.029+k*3.079;
      kit.box(x,ground(x,v)+.071,v-.231,.347,.374,.465,stone,chalk);
    }
  }
  for(const k of [-1,1])for(let j=0;j<16;j++){
    const v=-4.061-j*.154;
    const a=k*1.382-.171;
    rod(kit,roll(a-.986,v,.096),roll(a+.986,v,.096),.023,iron);
  }
  // Two independent lift gates and the feed screw at each opening.
  const {box}=kit,u=-.282,v=-7.323,y=ground(u,v)+.261;
  kit.place(u,y,v,0);
  box(0,-.324,0,6.151,.416,.514,stain,chalk);
  for(const k of [-1,0,1]){
    box(k*2.957,-.003,0,.396,1.511,.682,stone,chalk);
    box(k*2.957,.752,0,.474,.097,.731,post);
  }
  for(const k of [-1,1]){
    const x=k*1.482;
    box(x,.172,.006,2.636,.705,.148,0x304545);
    for(let i=0;i<6;i++)box(x,-.049+i*.113,-.094,2.562,.069,.082,indigo);
    for(const d of [-1,1]){
      box(x+d*1.208,.302,0,.067,.89,.317,iron);
      rod(kit,[x+d*1.181,.46,-.169],[x,-.002,-.171],.041,0x537b75);
    }
    box(x,.723,.077,2.649,.112,.232,iron);
    kit.barrel(x,0,[[.455,.032,iron],[1.044,.036]],7);
    kit.barrel(x,0,[[.815,.073,indigo],[.956,.071]],9);
    const p=t=>[x+.257*cos(t),1.005,.257*sin(t)];
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      rod(kit,p(a),p(a+PI/6),.017,0xa85a42);
      if(!(j%3))rod(kit,[x,1.005,0],p(a),.011,iron);
    }
  }
  block(u,v,3.129,.35,1.34);
  kit.place(0,0,0,0);
}
export function* canal(kit,ground,block){
  yield* stream(kit,ground);
  yield* bridge(kit,block);
  regulator(kit,ground,block);
}
