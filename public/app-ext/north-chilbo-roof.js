import {tile,ends,timber} from './north-chilbo-paint.js';

// Rows begin at the eave. The first two turn around the short hip,
// then the roof continues above the plaster at either gable.
const courses=[
  [0,0,0,0,.56],[.108,.09,.36,.045,.427],
  [.294,.259,1.061,.172,.225],[.547,.515,.97,.397,.144],
  [.817,.79,.827,.751,.134],[1,1,.703,1,.224]
];
const fascia=0x644332;
export function* cover(k,q){
  const {w,d,h,rise:t,stone,slate}=q;
  const W=w+1.076,D=d+1.529,mid=.581,n=14;
  function at(j,l,s){
    const [z,,u,a,b]=courses[l],f=2*j/n-1;
    return [f*(W-u),h+a*t+b*f**6,mid+s*(1-z)*D];
  }
  const shift=(p,a)=>[p[0],p[1]+a,p[2]];
  for(const s of [1,-1]){
    for(let j=0;j<n;j++){
      const x=tile[0]+j*tile[2]/n,width=tile[2]/n;
      for(let l=0;l<5;l++){
        const z=courses[l][1],next=courses[l+1][1];
        const uv=[x,tile[1]+(1-next)*tile[3],width,(next-z)*tile[3]];
        const a=at(j,l,s),b=at(j+1,l,s),c=at(j+1,l+1,s),e=at(j,l+1,s);
        // Reverse the back course so its normals point up too.
        const quad=s>0?[a,b,c,e]:[b,a,e,c];
        k.face(...quad,slate,uv,.926);
        if(l<2){
          const [p,r,u,v]=quad;
          k.face(shift(r,-.181),shift(p,-.181),shift(v,-.181),shift(u,-.181),0xb18154,timber,.92);
        }
      }
      const a=at(j,0,s),b=at(j+1,0,s);
      k.face(shift(a,-.198),shift(b,-.198),b,a,0xf1e3d3,[x,ends[1],width,ends[3]]);
      const p=at(j,5,s),r=at(j+1,5,s);
      k.face(p,r,shift(r,.185),shift(p,.185),0x443e39);
      const crown=v=>[v[0],v[1]+.187,v[2]+s*.149];
      k.face(shift(p,.142),shift(r,.142),crown(r),crown(p),0x796e65);
    }
    yield;
  }
  for(const j of [0,n]){
    const a=at(j,0,1),b=at(j,0,-1),e=at(j,2,1),r=at(j,2,-1);
    const hip=v=>[v[0],v[1]-.098,mid];
    const p=hip(a),o=hip(e);
    k.face(a,p,o,e,slate,tile);
    k.face(p,b,r,o,slate,tile);
    for(const v of [a,b]){
      k.face(shift(v,-.198),shift(p,-.198),p,v,0xe6d6c6,ends);
      k.face(shift(v,-.198),shift(p,-.198),shift(o,-.215),shift(v===a?e:r,-.215),fascia,timber);
    }
    for(const s of [1,-1]){
      const inner=u=>[Math.sign(u[0])*(w+.007),u[1]-.093,u[2]];
      for(let l=2;l<5;l++){
        const l0=at(j,l,s),l1=at(j,l+1,s);
        const a=inner(l0),b=inner(l1);
        k.face(l0,l1,shift(l1,-.224),shift(l0,-.224),fascia);
        k.face(a,b,l1,l0,0x9b7457);
        k.face(shift(a,-.077),shift(b,-.077),shift(l1,-.219),shift(l0,-.219),0x935f3b);
        k.face([a[0],h-.02,a[2]],[b[0],h-.02,b[2]],b,a,stone);
      }
    }
    const x=Math.sign(a[0])*(w+.022);
    for(let i=-1;i<=1;i++){
      const y=h+1.076+(i===0?.388:0),z=mid+i*.819;
      k.face([x,y-.207,z+.189],[x,y-.207,z-.189],[x,y+.207,z-.189],[x,y+.207,z+.189],0xf3f0e5,[334,76,34,28]);
    }
    const f=at(j,5,1);
    k.box(f[0],f[1]+.094,mid,.253,.446,.313,0x4b423a);
    yield;
  }
}
