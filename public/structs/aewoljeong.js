// Aewoljeong, beside Wolyeongji in Dream Forest. The four roof corners
// come from the mapped building in 11,-13. Beam heights, painted trim
// and the stairs are estimates from the path grade and Seoul's photos.
// https://mediahub.seoul.go.kr/archives/1283081
const {abs,cos,sin,PI,hypot,min,max}=Math;
const corners=[5679.7,-6146.5,5683.4,-6150.7,5687.7,-6147.7,5684.4,-6143.1];
const red=0x913729,wood=0x652d24,green=0x1e6255,jade=0x68a784;
const cream=0xe9cfa0,orange=0xc25732,stone=0xa69c8b,iron=0x35353a;
const tile=0x393e48,shadow=0x242832,edge=0x555960;
const rgb=new Map();
function tint(hex) {
  if(!rgb.has(hex))rgb.set(hex,[16,8,0].map(k=>((hex>>k&255)/255)**2.2));
  return rgb.get(hex);
}

// Keep the ordinary building if the source footprint changes. A worker
// with only the old two-argument exclusion hook must also keep the shell.
export function aewoljeong(P,wall,road,coll,box) {
  if(!wall||!road||P.length!==8||corners.some((p,i)=>!(abs(P[i]-p)<.05)))return false;
  const near=!!coll;
  const cx=5683.8,cz=-6147,floor=39.06;
  // Local +z faces the pond. Rotate a quarter turn for each roof face.
  let ux=8/hypot(8,6.2),uz=6.2/hypot(8,6.2);
  const point=(x,y,z)=>[cx+x*ux-z*uz,floor+y,cz+x*uz+z*ux];
  // Use the painted-wood finish in exterior-finishes.mjs for the
  // saturated reds. Stone and roof tiles keep the default wall material.
  const painted=5000;
  function timber(x,y,z,w,h,d,color) {
    box(wall,...point(x,y,z),w,h,d,tint(color),ux,uz,color===stone?0:painted,true);
  }
  function solid(x,z,w,d,top) {
    if(!near)return;
    const pts=[];
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const [a,,b]=point(x+i*w/2,0,z+j*d/2);
      pts.push(a,b);
    }
    const [a,,b]=point(x,0,z);
    const rx=(abs(ux)*w+abs(uz)*d)/2,rz=(abs(uz)*w+abs(ux)*d)/2;
    coll.push({pts,x0:a-rx,z0:b-rz,x1:a+rx,z1:b+rz,top:floor+top});
  }

  function vertex(p,i,j,k,color,detail) {
    const n=hypot(i,j,k);
    return wall.v(...point(...p),(ux*i-uz*k)/n,j/n,(uz*i+ux*k)/n,tint(color),detail);
  }
  function face(a,b,c,d,color,detail) {
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
    const i=y*w-z*v,j=z*u-x*w,k=x*v-y*u;
    const add=p=>vertex(p,i,j,k,color,detail);
    if(d)wall.q(add(a),add(b),add(c),add(d));
    else wall.t(add(a),add(b),add(c));
  }

  // A short flight follows road 52 down to the pond. Use the very same
  // horizontal faces for the visible treads and both clients' ground queries.
  function tread(left,right,back,front,y,color) {
    // Keep sidewalk detail 1 for navigation. Reserve negative local
    // coordinates for unpaved boards and dressed stone (exterior-finishes).
    const offset=y===0?16:32;
    const corner=(x,z)=>road.v(...point(x,y,z),0,1,0,tint(color),1,x-offset,z);
    road.q(corner(left,back),corner(left,front),corner(right,front),corner(right,back));
  }
  timber(0,-.32,0,3.8,.302,3.4,wood);
  if(near) {
    timber(0,-.105,0,3.82,.052,3.42,0x8f492d);
    timber(0,-.3,0,3.84,.058,3.44,0x4e241b);
  }
  const boards=near?20:1;
  for(let i=0;i<boards;i++) {
    const z=3.4*i/boards-1.7;
    const edge=z+3.4/boards;
    tread(-1.9,1.9,z,near?edge-.009:edge,0,[0x995434,0x89482e,0x915339][i%3]);
    if(near)tread(-1.9,1.9,edge-.009,edge,0,0x522e24);
  }
  for(let i=0;i<4;i++) {
    const z=1.7+.4*i,y=-.14*(i+1);
    if(near)timber(-.9,y-.47,z+.2,3.9,.462,.4,stone);
    tread(-2.85,1.05,z,z+.4,y,0xbdb3a2);
  }
  if(near)timber(0,-.4,-1.9,2.2,.272,.4,stone);
  tread(-1.1,1.1,-2.1,-1.7,-.12,0xbdb3a2);

  // Turned posts, stone shoes and the stacked ornament at the summit.
  function lathe(x,z,rings,count=8) {
    let prev;
    for(const [y,r,color] of rings) {
      const next=Array.from({length:count},(_,i)=>{
        const a=2*PI*i/count;
        return [x+r*cos(a),y,z+r*sin(a)];
      });
      if(prev)for(let i=0;i<count;i++) {
        const j=(i+1)%count;
        face(prev[i],next[i],r?next[j]:prev[j],r?prev[j]:null,color,color===red||color===wood?painted:undefined);
      }
      prev=next;
    }
  }
  const signs=[-1,1];
  for(const i of signs) {
    for(const j of signs) {
      const x=1.25*i,z=1.08*j;
      solid(x,z,.28,.28,2.44);
      if(near)timber(x,-.76,z,.34,.46,.34,stone);
      if(near) {
        lathe(x,z,[[0,.15],[.11,.15,stone],[.17,.11,cream],[.28,.12,wood],
          [1.78,.104,red],[1.82,.117,cream],[1.92,.12,jade],[2.02,.14,green],[2.1,.17,red]]);
        timber(x,2.08,z,.45,.14,.45,green);
        timber(x,2.2,z,.64,.13,.64,orange);
      } else timber(x,0,z,.23,2.36,.23,red);
    }

    // Rails along the sides leave both ends open to the mapped path.
    const x=i*1.74;
    solid(x,-.12,.18,2.42,.76);
    for(const h of (near?[.08,.64]:[.64]))timber(x,h,-.12,.11,.09,2.42,wood);
    for(let j=0;j<=8;j++) {
      if(!near&&j%8)continue;
      const end=j%4===0,z=j*.29-1.28,w=end ? .12:.046;
      timber(x,end?0:.17,z,w,end ? .78:.47,w,red);
      if(near)timber(x,end ? .78:.44,z,w+.036,.044,w+.036,end?wood:orange);
    }
  }

  // A square, flared roof. At each course the diagonal hips join exactly
  // at x = +/- z. Place the rounded tile ribs on the same grid as the pan.
  const R=2.86,N=near?10:2;
  const pitch=R/N;
  const rise=(x,z)=>2.63+1.36*(1-z/R)**1.65+.29*(x/R)**2;

  // Use the worker's hipped landing surface. The short ridge approximates
  // only the crown. Keep this contact above the walking path.
  if(near) {
    solid(0,0,2*R,2*R,rise(0,0));
    const roof=coll.at(-1);
    roof.bx=roof.x0;
    roof.bz=roof.z0;
    roof.rt=floor+2.44;
    roof.ridge=[cx-.04*ux,cz-.04*uz,cx+.04*ux,cz+.04*uz,1.36,R,R-.04];
  }
  function skin(k,i,h) {
    const x=i*pitch,z=k*pitch;
    return [x,rise(x,z)+h,z];
  }
  // Adjacent courses share their samples and normals. Use the derivatives
  // of rise() for the curved upper face and the ceiling below it.
  const dx=x=>.58*x/(R*R);
  const dz=z=>-1.36*1.65/R*max(0,1-z/R)**.65;
  function canopy() {
    const bottom=-.185;
    for(const sign of signs) {
      let last;
      for(let k=0;k<=N;k++) {
        const row=[];
        for(let i=-k;i<=k;i++) {
          const p=skin(k,i,sign>0?0:bottom);
          row.push(vertex(p,-sign*dx(p[0]),sign,-sign*dz(p[2]),sign>0?tile:green));
        }
        if(last)for(let j=0;j<2*k;j++) {
          const a=last[max(j-1,0)],b=row[j],c=row[j+1],d=last[min(j,last.length-1)];
          if(a===d) {
            if(sign>0)wall.t(a,b,c);
            else wall.t(c,b,a);
          } else if(sign>0)wall.q(a,b,c,d);
          else wall.q(c,b,a,d);
        }
        last=row;
      }
    }
    for(let i=-N;i<N;i++) {
      const band=(a,b,color)=>face(skin(N,i,a),skin(N,i+1,a),skin(N,i+1,b),skin(N,i,b),color,painted);
      if(near) {
        band(bottom,-.103,red);
        band(-.103,-.077,jade);
        band(-.077,0,shadow);
      } else band(bottom,0,red);
    }
  }

  // Run each half-round tile parallel to the others on its roof face.
  // The broader hip tiles cover the joins between faces.
  function rib(col,hip=false) {
    const r=hip ? .119 : .055,count=hip?5:3;
    let last,end;
    for(let k=abs(col);k<=N;k++) {
      const [x,y,z]=skin(k,hip?k:col,hip ? .018 : .003);
      const slope=hip?(dx(x)+dz(z))/2:dz(z),row=[];
      end=[];
      for(let i=0;i<=count;i++) {
        const a=i*PI/count,u=-cos(a)/(hip?Math.SQRT2:1),v=sin(a);
        const p=[x+r*u,y+r*v,z-(hip?r*u:0)];
        row.push(vertex(p,u-(hip?slope*v:0),v,(hip?-u:0)-slope*v,hip?edge:0x4a505c));
        end.push(p);
      }
      if(last)for(let i=0;i<count;i++)wall.q(last[i],row[i],row[i+1],last[i+1]);
      last=row;
    }
    for(let i=1;i<count;i++)face(end[0],end[i+1],end[i],null,hip?cream:edge);
  }

  // Dancheong bands and petal motifs on the lintels
  function paint(x,y,z) {
    const petal=(a,r)=>[x+r*cos(a),y+r*sin(a),z];
    for(let j=0;j<8;j++) {
      const a=j*PI/4;
      face(petal(a,0),petal(a-.39,.046),petal(a,.092),petal(a+.39,.046),j%2?orange:cream,painted);
    }
  }
  function bay(depth) {
    timber(0,2.26,depth,3.44,near ? .26 : .57,.27,green);
    if(!near)return;
    timber(0,2.52,depth,3.46,.27,.3,red);
    for(const y of [2.26,2.47])timber(0,y,depth,3.52,.04,.292,jade);
    timber(0,2.69,depth,3.46,.056,.325,cream);
    timber(0,2.78,depth,3.48,.12,.34,green);
    for(let i=-5;i<=5;i++)paint(i*.3,2.385,depth+.14);
    for(let i=-6;i<=6;i++) {
      const x=i*.28,y=rise(x,R);
      const corner=(s,z)=>[x+s,rise(x,z)-.232,z];
      face(corner(-.056,R),corner(-.056,1.9),corner(.056,1.9),corner(.056,R),i%2?red:jade,painted);
      face([x-.056,y-.232,R],[x+.056,y-.232,R],[x+.056,y-.18,R],[x-.056,y-.18,R],cream);
    }
  }
  for(let side=0;side<4;side++) {
    bay(side%2?1.25:1.08);
    canopy();
    if(near) {
      for(let i=1-N;i<N;i++)rib(i);
      rib(0,true);
    }
    const next=-uz;
    uz=ux;
    ux=next;
  }
  lathe(0,0,near?
    [[3.85,.25],[4.02,.26,edge],[4.07,.12,shadow],[4.17,.18,iron],[4.28,.09,edge],
     [4.36,.13,shadow],[4.44,.06,edge],[4.51,.088,iron],[4.66,0,edge]]:
    [[3.85,.2],[4.22,.14,iron],[4.66,0,edge]]);
  // Lower landing at the foot of the stairs, in the same local frame.
  const step=[point(-2.85,-.64,3.3),point(.15,-.64,3.3)];
  return {wall,road,coll,step};
}
