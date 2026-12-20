// A single transparent pass follows the film on nearby agricultural arches.
// Shadow and weather are already present on the opaque shell. The bindings
// only darken it, so they need neither a light rig nor a shadow pass.
const vertexShader=`
  attribute vec4 cloth;
  varying vec4 vCloth;
  varying float vDistance;
  void main() {
    vCloth=cloth;
    vec4 p=modelViewMatrix*vec4(position,1.);
    vDistance=-p.z;
    gl_Position=projectionMatrix*p;
  }
`;
const fragmentShader=`
  varying vec4 vCloth;
  varying float vDistance;
  uniform float uRadius;
  float line(float d,float width,float pixel){
    float aa=max(.001,pixel*.61);
    return min(1.,width/aa)*(1.-smoothstep(max(0.,width-aa),width+aa,abs(d)));
  }
  void main(){
    vec2 grid=vCloth.xy;
    vec2 pixel=fwidth(grid);
    float px=max(pixel.x,pixel.y);
    float x=grid.x,y=grid.y;
    float wave=sin(11.21*x+sin(3.9*x))*.012+sin(y*6.+.3*x)*.008;
    float bow=sin(x*1.77)*.015+sin(x*3.75+.32)*.009;
    vec2 cap=vec2(x,max(0.,y))*vCloth.zw;
    float ring=1.-length(cap);
    float edge=line(ring,max(.005,.045*vCloth.w),fwidth(ring));
    float tie=line(y-.062-bow,.016,pixel.y);
    float low=line(y+.309-bow*1.24+wave*.42,.012,pixel.y);
    // Repeating supports, finer tension lines and shallow wrinkles.
    float pole=line(fract(x*.5+.5+wave*.13)-.5,.009,pixel.x*.5);
    float cord=line(fract(x*2.+.5+y*.009+wave)-.5,.016,pixel.x*2.);
    float crease=sin(x*6.283+.17*y)*.45+sin(x*17.1+.3*y)*.4+sin(x*9.75-.41*y)*.15;
    float ribs=sin(12.566*x+crease*.125);
    float fine=sin(x*132.+2.8*crease+y*2.3+wave*127.);
    float ties=line(fract(x*2.+.5)-.5,.044,pixel.x*2.)*line(y-.062-bow,.049,pixel.y);
    float run=sin(x*51.8+crease*1.71+sin(y*1.1)*1.12);
    float cam=1.-smoothstep(.07,.205,px);
    float fold=(.086+.038*crease+.022*ribs+.017*run)*cam+.071*(.5+.5*fine)*(1.-smoothstep(.005,.035,px));
    float shadow=max(pole*.44,cord*.255)*cam;
    float s=max(max(ties*.65,max(tie,low)*.54),edge*.71);
    float fade=1.-smoothstep(.62,1.,vDistance/uRadius);
    float a=max(s*(1.-smoothstep(.09,.23,pixel.y)),fold+shadow)*fade;
    gl_FragColor=vec4(.117,.113,.107,a);
  }
`;

// Run lengths are triangle fans in the same order as the worker's shell.
// A cap spans the short axis. The sheets on the long faces and the roof
// use the same metre coordinates so lines continue across the eaves.
function append({row,cover},vertices,folds,index,start,i) {
  const {points,panels}=cover;
  const [x,z,X,Z,rise,run]=row.ridge;
  const len=Math.hypot(X-x,Z-z), dx=(X-x)/len, dz=(Z-z)/len;
  vertices.set(points,3*start);
  let j=0,p=4*start;
  for(const panel of panels) {
    const n=Math.abs(panel), across=panel<0;
    for(let k=0;k<n;k++){
      const a=points[j++]-x, y=points[j++], c=points[j++]-z;
      folds[p++]=across ? c*dx-a*dz : a*dx+c*dz;
      folds[p++]=y-row.top+rise;
      folds[p++]=across ? 1/run : 0;
      folds[p++]=across ? 1/rise : 0;
    }
    // A sub-pixel cut can collapse to a point or a segment after packing.
    for(let k=2;k<n;k++){
      index[i++]=start;
      index[i++]=start+k-1;
      index[i++]=start+k;
    }
    start+=n;
  }
  return i;
}

export function bindings(T,scene) {
  const uRadius={value:0};
  const material=new T.ShaderMaterial({
    uniforms:{uRadius},
    vertexShader,fragmentShader,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,side:T.DoubleSide,
  });
  material.forceSinglePass=true;
  const seen=new Set();
  let mesh;
  function release(){
    if(mesh) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh=null;
    }
  }
  function show({rows,radius}) {
    uRadius.value=radius;
    // Crossing a row can reorder equally close houses. Reuse the mesh
    // until the actual set changes or the worker replaces a tile.
    if (seen.size===rows.length && rows.every(({cover})=>seen.has(cover))) return;
    seen.clear();
    for (const row of rows) seen.add(row.cover);
    release();
    if (!rows.length) return;
    // Copy directly into the final typed arrays. Dense plots hold several
    // thousand points. Avoid allocating and copying a second set on a walk.
    let n=0,count=0;
    for(const {cover} of rows) {
      n+=cover.points.length/3;
      for(const face of cover.panels)count+=3*Math.max(0,Math.abs(face)-2);
    }
    if(!count)return;
    const vertices=new Float32Array(3*n), folds=new Float32Array(4*n);
    const index=n>65535 ? new Uint32Array(count) : new Uint16Array(count);
    let v=0,i=0;
    for(const item of rows){
      i=append(item,vertices,folds,index,v,i);
      v+=item.cover.points.length/3;
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(vertices,3));
    geometry.setAttribute('cloth',new T.BufferAttribute(folds,4));
    geometry.setIndex(new T.BufferAttribute(index,1));
    mesh=new T.Mesh(geometry,material);
    mesh.name='KP greenhouse bindings';
    scene.add(mesh);
  }
  return {show, dispose(){release();seen.clear();material.dispose();}};
}
