// 광주 양림동 펭귄마을. The lane behind the community centre is still
// open. Signs, a collection of household objects and the clock frontage
// are estimates from street photos, with original designs for the pieces.
import { model, at, hidden, lettering } from './steel.js';

const {abs, PI, sin, cos, hypot, floor} = Math;
const tau=PI*2, gold=0xdbae58, umber=0x693d28, oak=0x99502b, cream=0xf5ebc9;
const ink=0x252d32, iron=0x414345, tin=0x8e9693, aqua=0x288a93, brick=0xaf4b35;
const strokes={
  펭:[[0,.4,4.5,.4],[0,4.4,4.5,4.4],[1,.4,1,4.4],[3.6,.4,3.6,4.4],
    [4.8,2.3,6.9,2.3],[6.9,0,6.9,5],[9.5,0,9.5,5],
    [3.1,6.3,7.2,6.3,8.5,7.4,8.5,8.7,7.2,9.9,3.1,9.9,1.9,8.7,1.9,7.4,3.1,6.3]],
  귄:[[.6,.3,5.5,.3,5.5,2.3],[0,3.9,7,3.9],[3.5,3.9,3.5,6.3],[9.3,0,9.3,6.7],
    [1.5,7.2,1.5,9.7,9.4,9.7]],
  마:[[.2,.9,5,.9,5,8.8,.2,8.8,.2,.9],[7.7,0,7.7,10],[7.7,4.4,10,4.4]],
  을:[[3.1,.1,7,.1,8.4,1,8.4,2.4,7,3.3,3.1,3.3,1.7,2.4,1.7,1,3.1,.1],[0,5,10,5],
    [1.3,6.6,8.7,6.6,8.7,8.3,1.3,8.3,1.3,10,8.8,10]],
  공:[[1,.2,8.6,.2,8.6,3.4],[4,2.1,4,4.7],[0,4.7,10,4.7],[3,6.3,7,6.3,8.6,7.6,8.6,8.7,7,10,3,10,1.5,8.7,1.5,7.6,3,6.3]],
  예:[[1.5,1,3,1,4.2,2.6,4.2,6.8,3,8.4,1.5,8.4,.3,6.8,.3,2.6,1.5,1],[4.2,3,6.8,3],[4.2,6.6,6.8,6.6],[6.8,.3,6.8,9.6],[9.5,0,9.5,10]],
  거:[[0,1.2,5,1.2,5,4.9,3.6,7.2,.6,9.4],[5,4.9,9,4.9],[9,0,9,10]],
  리:[[0,1,5.1,1,5.1,4.6,0,4.6,0,8.7,5.5,8.7],[9,0,9,10]],
  시:[[4,1,3.1,5,.3,8.8],[3,5,6.4,8.7],[8.9,0,8.9,10]],
  계:[[.2,.9,4,.9,3.1,5,.1,8.7],[3.7,3.4,6.3,3.4],[2.3,6.4,6.3,6.4],[6.3,.3,6.3,9.7],[9.5,0,9.5,10]],
  기:[[.4,1,5.7,1,5.7,4.4,4.1,7,.3,9],[8.8,.1,8.8,10]],
  타:[[4.8,1,.4,1,.4,8.9,5.4,8.9],[.4,4.9,4.9,4.9],[7.7,0,7.7,10],[7.7,4.4,10,4.4]],
  자:[[0,1.4,5.8,1.4],[3.2,1.4,2.5,5,.2,8.8],[2.7,5,5.5,8.3],[7.7,0,7.7,10],[7.7,4.4,10,4.4]],
  전:[[0,.6,5.3,.6],[2.7,.6,2.2,3.3,0,5.9],[2.2,3.3,5.2,5.3],[5.4,3,9,3],[9,0,9,7],[1.8,7,1.8,9.6,9.1,9.6]],
};
const frames=[
  [-28,-3.41,PI+.1747], [-9.45,-.84,PI+.6443],
  [-20.55,-3,PI+.21], [-.816,-12.205,.0512],
];
export function samples({x,z}) {
  return [[x,z],...frames.map(([a,b])=>[x+a,z+b])];
}

export function build({THREE,x,z,height}) {
  const {face,solid,block,finish}=model(THREE,x,z);
  const base=height(x,z);
  const fronts=frames.map(([a,b,t])=>{
    const f={x:x+a,z:z+b,u:cos(t),v:sin(t)};
    const y=height(f.x,f.z)-base;
    const p=(u,h,d)=>[f.x+f.u*u-f.v*d,y+h,f.z+f.v*u+f.u*d];
    function box(left,right,low,high,back,front,color,omit=0) {
      block(f,left,right,back,front,low+y,high+y,color,false,back,front,false,omit);
    }
    function barrier(l,r,low,high,a,b) {
      return solid([at(f,l,a),at(f,r,a),at(f,r,b),at(f,l,b)],low+y+base,high+y+base);
    }
    function panel(l,r,b,t,d,col) {
      face(p(l,b,d),p(r,b,d),p(r,t,d),p(l,t,d),col);
    }
    function bar(u,v,s,t,w,d,col) {
      const m=w/(2*hypot(t-v,s-u)),a=(t-v)*m,b=(s-u)*m;
      face(p(u+a,v-b,d),p(s+a,t-b,d),p(s-a,t+b,d),p(u-a,v+b,d),col);
    }
    function circle(u,h,r,d,col,n=12,ry=r,back) {
      const c=p(u,h,d);
      let v=p(u+r,h,d);
      for(let i=1;i<=n;i++) {
        const a=tau*i/n, w=p(u+cos(a)*r,h+sin(a)*ry,d);
        face(c,v,w,w,col);
        if(back!==undefined) {
          const rear=(x,y)=>p(u+r*x,h+ry*y,back),t=a-tau/n;
          face(rear(cos(t),sin(t)),rear(cos(a),sin(a)),w,v,col);
        }
        v=w;
      }
    }
    // A rolled rim, recessed dial and individual hands. Nothing ticks.
    function dial(u,h,r,d,id) {
      const n=r>.22?16:12;
      const rim=[0x724733,ink,aqua,0x9d7035,brick,0x414861,0xb28f58][id%7];
      const point=(k,q,w)=>p(u+r*cos(k*tau/n)*q,h+r*sin(k*tau/n)*q,d+w);
      let a=point(0,1,-.009),b=point(0,1,.055),c=point(0,.82,.047);
      for(let k=1;k<=n;k++) {
        const A=point(k,1,-.009),B=point(k,1,.055),C=point(k,.82,.047);
        face(a,A,B,b,iron);
        face(b,B,C,c,rim);
        a=A; b=B; c=C;
      }
      const dark=id%9===5;
      circle(u,h,.821*r,d+.048,dark?0x364e58:id%3?cream:0xe6dfbd,n);
      const mark=dark?cream:ink;
      const tick=(angle,l,g,width,col,y)=>{
        const a=r*sin(angle),b=r*cos(angle);
        bar(u+a*l,h+b*l,u+a*g,h+b*g,width*r,d+y,col);
      };
      for(let i=0;i<12;i+=r>.20 ? 1 : 3)tick(i*PI/6,i%3 ? .62 : .55,.73,i%3 ? .042 : .075,mark,.052);
      tick(id*1.31+.45,-.09,.46,.098,mark,.055);
      tick(id*4.02-1.36,-.13,.64,.062,mark,.058);
      circle(u,h,.085*r,d+.060,dark?gold:brick,6);
    }
    return {p,box,barrier,panel,bar,circle,dial};
  });
  entrance(fronts[0]);
  wall(fronts[1]);
  garden(fronts[2]);
  clocks(fronts[3]);
  const result=finish();
  result.mesh.position.y=base;
  return result;

  function entrance({p,box,barrier,panel,circle,bar}) {
    box(-3.67,3.67,-.45,.42,-.19,.19,0xa5a29a,hidden.bottom);
    box(-3.64,3.64,.42,2.49,-.14,.14,0xb79b82,hidden.bottom);
    // On the fallback map the rear is exposed beside the lane.
    box(-3.62,3.62,.42,2.458,-.152,-.137,0xd1c6af,hidden.bottom|hidden.right);
    for(const u of [-2.53,0,2.53])box(u-.079,u+.079,.41,2.482,-.205,-.148,0xb7ad96,hidden.right);
    barrier(-3.715,3.715,-.45,2.49,-.21,.232);
    const clay=[0x874335,0x9d543c,0x844a3f,0x93422d,0xa75339,0x8b4436];
    for(let j=0;j<15;j++)for(let k=0;k<20+j%2;k++) {
      const a=-3.60+.36*(k-.5*(j%2)),b=.44+j*.135;
      panel(Math.max(a,-3.60),Math.min(a+.344,3.6),b,b+.122,.146,clay[(k*7+j*j+floor(k*j/5))%clay.length]);
    }
    for(const u of [-3.63,3.63])box(u-.085,u+.085,-.40,2.51,-.21,.21,0xece6d6,hidden.bottom);
    box(-3.76,3.76,2.46,2.59,-.28,.28,0xe3d9c2);
    // Half-round roof covers and the low white cornice of the brick sign.
    const roof=(u,v,w)=>p(u,2.80-.42*abs(v)+w,v);
    for(const side of [-1,1]) {
      const d=side*.48,u=side*3.82;
      const ridge=roof(u,0,0);
      face(roof(u,-.48,0),roof(u,.48,0),ridge,ridge,0x534f48);
      face(roof(-3.82,0,0),roof(-3.82,d,0),roof(3.82,d,0),roof(3.82,0,0),0x534f48);
      for(let i=0;i<37;i++) {
        const a=-3.78+.21*i;
        for (const t of [-.054,.054])
          face(roof(a,0,.055),roof(a,d,.055),roof(a+t,d,0),roof(a+t,0,0),0x766e5f);
      }
      box(-3.83,3.83,2.543,2.604,d-.017,d+.017,0x423b37);
    }
    box(-3.82,3.82,2.586,2.599,-.48,.48,0x493f38,hidden.top);
    box(-3.85,3.85,2.77,2.89,-.079,.079,0x4b4943);
    barrier(-3.85,3.85,2.46,2.89,-.48,.48);
    // Letterforms drawn here for the place name, on a reclaimed board.
    box(-1.36,3.37,.91,2.04,.145,.232,0x2d4845,hidden.left);
    panel(-1.25,3.26,1.005,1.945,.235,0x395550);
    for(const a of [-1.279,3.29])for(const y of [1.01,1.94])circle(a,y,.028,.240,gold,7);
    lettering('펭귄마을',strokes,(u,h)=>p(1.005+u*.080,1.47-h*.069,.249),face,cream);
    // Enamel discs, rivets and a triangular scrap for a beak.
    box(-3.36,-1.68,.58,2.32,.138,.152,aqua,hidden.left);
    circle(-2.52,1.46,.742,.158,0xa5c6b0,18);
    circle(-2.52,1.46,.467,.168,ink,16,.67);
    circle(-2.52,1.27,.325,.175,cream,14,.418);
    for(const side of [-1,1]) {
      circle(-2.52+.142*side,1.797,.052,.198,gold,8);
      bar(-2.52+.4*side,1.57,-2.52+.59*side,1.21,.132,.181,ink);
      bar(-2.52+.18*side,.843,-2.52+.369*side,.816,.084,.183,gold);
    }
    const beak=p(-2.396,1.705,.205);
    face(p(-2.644,1.705,.205),p(-2.52,1.567,.205),beak,beak,gold);
  }

  function clocks({box,barrier,panel,bar,circle,dial}) {
    // Place the display against the 8 m south elevation of the existing
    // single-storey shop. No second building or replacement footprint.
    box(-3.451,3.94,-.42,.39,-.247,.24,0x8a8171,hidden.bottom);
    box(-3.441,3.93,.39,3.14,-.22,.092,0xc4a88a,hidden.bottom);
    barrier(-3.451,3.94,-.42,3.15,-.247,.266);
    for(const u of [-3.421,-2.2,-1.21,-.58,1.81,3.91]) box(u-.041,u+.041,.38,3.12,.085,.162,umber,hidden.left);
    box(-3.48,3.98,2.47,2.54,.074,.18,umber,hidden.left);
    box(-3.47,3.97,3.04,3.19,-.229,.576,0x6f4026);
    box(-3.46,3.96,3.19,3.26,-.232,.588,0x814732);
    for(let i=0;i<21;i++)box(-3.43+i*.365,-3.37+i*.365,2.94,3.04,.11,.523,oak,hidden.top);
    box(-3.48,3.98,3,3.14,.57,.62,0x403b35);
    for(let k=0;k<8;k++) {
      const a=-3.32+k*1.01;
      box(a,a+.041,2.993,3.149,.55,.63,0x93735a);
    }
    barrier(-3.48,3.98,2.94,3.26,-.23,.62);
    // A low stone stoop and a threshold at the closed door.
    for(const [d,e,y] of [[.24,.908,.39],[.908,1.206,.26],[1.206,1.504,.13]]) {
      box(-2.255,-1.15,-.32,y,d,e,0xaca79c,hidden.left|hidden.bottom);
      barrier(-2.255,-1.15,-.32,y,d,e).walkableRoof=true;
    }
    // Old window bars, wooden door and lintel.
    panel(-2.16,-1.25,.39,2.47,.10,0xa97145);
    for(let i=0;i<5;i++)panel(-2.13+i*.178,-1.983+i*.178,.43,1.26,.114,oak);
    panel(-2.09,-1.32,1.34,2.32,.116,0x384749);
    bar(-2.025,1.44,-2.025,1.785,.04,.143,gold);
    panel(-.54,1.77,.77,2.44,.105,0x304449);
    for(const u of [-.48,.251,1.01]) {
      panel(u,u+.68,.84,2.38,.109,0x4d6569);
      bar(u+.09,1.45,u+.58,1.96,.058,.117,0x718889);
    }
    for(const u of [-.554,.21,.973,1.737])panel(u,u+.036,.77,2.47,.133,umber);
    box(-.62,1.85,.73,.81,.095,.33,oak,hidden.left);
    box(-.62,1.85,.635,.731,.095,.291,umber,hidden.left|hidden.top);
    for(let j=0;j<11;j++) {
      const a=-.598+j*.22;
      panel(a,a+.187,.648,.717,.295,j%2?0x824a2c:0x955638);
    }
    const row=[-3.09,-2.512,-1.94,-1.46,-.895,-.29,.286,.899,1.49,2.08,2.61,3.12,3.64];
    row.forEach((u,j)=>dial(u,2.754,.149+.016*(j%3),.099,j));
    let serial=15;
    for(const [u,r,n] of [[-3.134,.201,4],[-2.59,.309,2],[-.925,.204,4],[2.211,.298,3],[2.964,.364,2],[3.634,.214,4]]) {
      for(let k=0;k<n;k++) {
        const h=2.386-r-k*1.82/n;
        if(n===2) {
          box(u-r-.02,u+r+.02,h-.478,h+r+.051,.092,.15,umber,hidden.left);
          panel(u-r+.033,u+r-.033,h-.46,h+r+.008,.157,oak);
          bar(u,h-.415,u,h-.249,.017,.163,gold);
          circle(u,h-.405,.052,.166,gold,10);
          for(const t of [-1,1])panel(u+t*r-.011,u+t*r+.011,h-.45,h+r,.165,0xb47742);
        }
        const square=n===4 && (k+floor(u))%2===0;
        if(square) {
          box(u-r-.011,u+r+.011,h-r-.011,h+r+.011,.088,.133,k>1?umber:gold,hidden.left);
          panel(u-r+.008,u+r-.008,h-r+.008,h+r-.008,.139,k>1?oak:umber);
        }
        dial(u,h,r,n===2 ? .157 : square ? .14 : .096,serial++);
      }
    }
    // A low bench and jars on the masonry sill.
    for(const u of [2.22,3.52])box(u-.068,u+.068,-.30,.38,.54,.88,iron,hidden.bottom);
    for(const v of [.471,.628,.785])box(2,3.74,.377,.445,v,v+.15,0x985b34);
    barrier(2,3.74,-.30,.445,.471,.935).walkableRoof=true;
    for(const u of [-.47,-.1,.3,.68,1.1,1.57]) {
      box(u-.123,u+.123,.802,.97,.123,.322,u<.3?brick:aqua,hidden.bottom);
      box(u-.13,u+.13,.93,.98,.115,.332,umber,hidden.left);
      for(const k of [-1,0,1]) {
        const a=u+k*.072, h=1.112-.054*abs(k)+.042*cos(4*u),d=.255+k*.035;
        circle(a,h-.055,.08,d,k?0x5b762e:0x829738,8,.119,.176);
        circle(a,h+.039,.054,d+.017,u<.3?0xb3395c:cream,7);
      }
    }
  }

  function wall({p,box,barrier,panel,bar,circle,dial}) {
    // A white garden wall and blue gate. The hardware is a separate
    // arrangement of everyday objects inspired by the alley.
    box(-3.69,3.69,-.40,.25,-.162,.162,0x999387,hidden.bottom);
    box(-3.66,3.66,.25,2.24,-.118,.118,0xe6dfd0,hidden.bottom);
    box(-3.75,3.75,2.23,2.32,-.21,.21,0x766356,hidden.bottom);
    barrier(-3.75,3.75,-.4,2.32,-.21,.23);
    for(const u of [-3.65,-2.72,-1.55,1.08,2.81,3.66])
      box(u-.05,u+.05,.21,2.24,-.144,.144,0xc3b7a3,hidden.bottom|hidden.top);
    box(-2.72,-1.55,.15,2.12,.119,.174,0x365359,hidden.left);
    for(let i=0;i<6;i++) {
      const a=-2.662+i*.178;
      panel(a,a+.166,.21,2.047,.181,i%2?0x28889b:0x2f93a3);
    }
    for(const h of [.49,1.73])panel(-2.66,-1.62,h,h+.067,.19,0x296775);
    for(const u of [-2.15,-1.999,-1.85])circle(u,.521,.021,.195,tin,6);
    panel(-2.69,-1.58,.25,2.13,-.126,0x296775);
    bar(-2.61,.38,-1.63,2.026,.067,-.138,0x365359);
    circle(-1.779,1.013,.07,.215,gold,10);
    // The old bike and a second rim live on the wall rather than
    // occupying the route between the signpost and the clocks.
    function wheel(u,h,r) {
      for(let i=0;i<16;i++) {
        const a=i*PI/8,b=a+PI/8;
        const x=u+r*cos(a),y=h+r*sin(a);
        bar(u,h,x,y,.009,.146,tin);
        bar(x,y,u+r*cos(b),h+r*sin(b),.043,.149,ink);
      }
      circle(u,h,.036,.165,iron,8);
    }
    wheel(-.818,.925,.342); wheel(.32,.925,.342);
    for(const [a,b,c,d] of [[-.818,.925,-.232,.925],[-.232,.925,.153,1.392],[.153,1.392,-.34,1.392],
      [-.34,1.392,-.818,.925],[-.232,.925,-.397,1.513],[.32,.925,.096,1.591]])
      bar(a,b,c,d,.041,.174,brick);
    bar(-.523,1.531,-.269,1.531,.056,.186,ink);
    bar(.065,1.595,.308,1.64,.035,.182,iron);
    circle(-.232,.925,.105,.179,iron);
    bar(-.30,.815,-.162,1.035,.024,.192,tin);
    for(const [u,h] of [[-.30,.815],[-.162,1.035]])panel(u-.054,u+.054,h-.015,h+.015,.197,iron);
    bar(-1.37,1.876,.87,1.876,.052,.15,umber);
    for(const u of [-.83,.32])bar(u,1.273,u,1.88,.014,.144,iron);
    // Framed guitar and hanging pans.
    box(1.22,2.67,.46,2.055,.119,.154,0x654232,hidden.left);
    panel(1.29,2.60,.53,1.985,.162,0x9d624a);
    circle(1.68,.902,.262,.169,0xe0a751);
    circle(1.68,1.175,.213,.173,0xe0a751);
    bar(1.68,1.174,1.68,1.752,.099,.178,umber);
    circle(1.68,1.068,.088,.181,0x482d21);
    panel(1.579,1.781,.817,.86,.189,umber);
    for(let i=-1;i<2;i++)bar(1.68+i*.021,.853,1.68+i*.018,1.787,.007,.19,cream);
    for(let j=0;j<5;j++)panel(1.629,1.731,1.422+j*.062,1.432+j*.062,.185,tin);
    panel(1.605,1.755,1.753,1.911,.191,umber);
    for(const [u,h,v] of [[2.23,.865,-.07],[2.31,1.499,.086]]) {
      bar(u,h,u+v,h+.321,.052,.174,iron);
      circle(u,h,.195,.181,tin);
      circle(u,h,.16,.184,iron);
      circle(u,h,.128,.188,0x6a6c69);
    }
    dial(-3.19,1.546,.298,.121,11);
    box(3.04,3.175,-.31,2.48,.18,.315,umber,hidden.bottom);
    barrier(2.258,3.965,.54,2.50,.19,.40);
    barrier(3.04,3.175,-.31,.55,.18,.315);
    const colors=[aqua,0xcc7453,0xe4ad43,0x717e47,0xb86a66,0x48849b,0xead5ac];
    for(let i=0;i<colors.length;i++) {
      const h=.55+i*.278,side=i%3===1?1:-1;
      const u=3.112+side*.14;
      box(u-.554,u+.554,h,h+.214,.307,.391,colors[i],side===1?hidden.end:hidden.start);
      const k=u+side*.554,tip=p(k+.158*side,h+.107,.391);
      const up=p(k,h+.214,.391);
      const rear=p(k+.158*side,h+.107,.307),base=p(k,h,.307);
      face(p(k,h,.391),tip,up,up,colors[i]);
      face(base,p(k,h+.214,.307),rear,rear,colors[i]);
      face(base,rear,tip,p(k,h,.391),colors[i]);
      face(up,tip,rear,p(k,h+.214,.307),colors[i]);
      for(const w of [-.467,.467])circle(u+w,h+.104,.019,.398,iron,6);
      // New labels name the collection without reproducing shop signs.
      const label=['시계','펭귄마을','기타','자전거','펭귄','전시','공예거리'][i];
      lettering(label,strokes,(x,y)=>p(u+x*.0152,h+.107-y*.0138,.404),face,
        i===1||i===2||i===6?ink:cream);
    }
  }

  function garden({p,box,barrier,circle,bar}) {
    const cap=0x536054, black=0x303c42;
    box(-1.87,1.87,-.42,.36,-.57,.57,0xb77155,hidden.bottom);
    box(-1.9,1.9,.355,.423,-.59,.59,0x8b7d65);
    barrier(-1.9,1.9,-.42,.423,-.59,.59).walkableRoof=true;
    function vessel(u,d,steps,n=10) {
      const pt=(j,i)=>p(u+steps[j][1]*cos(i*tau/n),steps[j][0],d+steps[j][1]*sin(i*tau/n));
      for(let j=1;j<steps.length;j++)for(let i=0;i<n;i++)
        face(pt(j-1,i),pt(j,i),pt(j,i+1),pt(j-1,i+1),steps[j][2]);
      const j=steps.length-1;
      for(let i=1;i<n-1;i++) {
        const a=pt(j,i);
        face(pt(j,0),pt(j,i+1),a,a,steps[j][2]);
      }
    }
    // Two new assemblies of salvaged oil drums, tin lids and cut scrap.
    for(const [u,s,body] of [[-.536,1,black],[.412,.72,cap]]) {
      const d=-.06,at=y=>.422+s*y;
      vessel(u,d,[[0,.322],[.072,.346,iron],[.12,.305,tin],[.945,.305,body],
        [1.04,.25,body],[1.09,.125,body],[1.15,.125,gold],[1.215,.205,black],
        [1.415,.205,black],[1.465,.154,tin]].map(([h,r,c])=>[at(h),r*s,c]),12);
      const front=d+.317*s;
      circle(u,at(.54),.236*s,front,cream,14,.329*s,d+.12*s);
      for(const j of [-1,0,1])circle(u,at(.54+.16*j),.022*s,front+.008,iron,7);
      for(const side of [-1,1]) {
        const a=p(u+.289*s*side,at(.88),d),b=p(u+.333*s*side,at(.58),d+.016);
        const c=p(u+.556*s*side,at(.36),d+.09);
        face(a,b,c,c,black);
        const eye=u+.093*s*side;
        circle(eye,at(1.355),.045*s,d+.212*s,gold,8,.045*s,d+.106*s);
        circle(eye,at(1.355),.021*s,d+.216*s,black,8);
      }
      const tip=p(u,at(1.184),d+.311*s);
      const edge=p(u+.103*s,at(1.303),d+.169*s);
      const left=p(u-.103*s,at(1.303),d+.169*s),chin=p(u,at(1.197),d+.162*s);
      face(left,tip,edge,edge,brick);
      face(left,chin,tip,tip,brick);
      for(const sign of [-1,1]) {
        const x=u+sign*.154*s;
        box(x-.081*s,x+.081*s,.423,at(.066),d+.187*s,d+.38*s,gold,hidden.bottom);
      }
      face(edge,tip,chin,chin,brick);
      barrier(u-.38*s,u+.38*s,.414,at(1.465),d-.346*s,d+.38*s);
    }
    const pots=[[-1.51,-.178,.21],[-1.19,.316,.171],[1.42,-.19,.267],[1.12,.276,.192]];
    for(const [u,d,r] of pots) {
      const h=.423;
      vessel(u,d,[[h,r*.7],[h+r*1.64,r,oak],[h+r*1.77,r*1.06,brick],[h+r*1.87,r*1.03,umber]],9);
      for(let i=-2;i<=2;i++) {
        const a=u+i*r*.41,b=h+r*(3.24-.31*abs(i)),k=d+i*.01;
        bar(u,h+r*1.82,a,b,.023,k,cap);
        circle(a,b-.047,r*.37,k+.013,0x678340,7,r*.58,k-.032);
        circle(a,b+r*.22,r*.29,k+.024,i%2?0xf3d06b:0xb14154,7,r*.29,k-.042);
        circle(a,b+r*.22,r*.124,k+.031,gold,6);
      }
      barrier(u-r,u+r,.414,h+r*3.28,d-r,d+r);
    }
  }
}
