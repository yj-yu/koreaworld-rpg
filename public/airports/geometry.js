// Geometry is local to the airfield. This keeps sub-metre paint and window
// frames stable even at Jeju, over 450 km from the map's origin.
export function batch(T,root,material,resetOnFinish=false) {
  // Only textured pavement samples UVs. Skip the staging array as well
  // as the GPU attribute for paint, terminal panels and bridge frames.
  const pages=[],uv=material.map?[]:null,colour=new T.Color();
  // Stage 256 quads per page at the final vertex precision. Large halls
  // don't need a growing array of doubles alongside the GPU attributes.
  const pageSize=256*12;
  let size=0,lastHex;
  function quad(p,q,r,s,c,u=1,v=1) {
    const i=size%pageSize;
    // Store one RGB triple per face after the position block.
    if(!i)pages.push(new Float32Array(pageSize+pageSize/4));
    const a=pages[pages.length-1];
    a[i]=p[0];a[i+1]=p[1];a[i+2]=p[2];
    a[i+3]=q[0];a[i+4]=q[1];a[i+5]=q[2];
    a[i+6]=r[0];a[i+7]=r[1];a[i+8]=r[2];
    a[i+9]=s[0];a[i+10]=s[1];a[i+11]=s[2];
    size+=12;
    // Consecutive faces of a box usually share a hex colour.
    if(typeof c!=='number' || c!==lastHex)colour.set(c);
    lastHex=c;
    const j=pageSize+i/4;
    a[j]=colour.r;a[j+1]=colour.g;a[j+2]=colour.b;
    // Every pavement rectangle starts at (0,0). Keep only its repeat counts.
    if(uv)uv.push(u,v);
  }
  function finish() {
    const g=new T.BufferGeometry(), positions=new Float32Array(size);
    g.setAttribute('position',new T.BufferAttribute(positions,3));
    // Expand directly into the final arrays once the number of faces is
    // known. WebGL reserves 0xffff as the fixed primitive restart index.
    const count=positions.length/3, Index=count>65535?Uint32Array:Uint16Array;
    const indices=new Index(count/4*6), rgb=new Float32Array(positions.length);
    for(let page=0,k=0;page<pages.length;page++) {
      const offset=page*pageSize, length=Math.min(pageSize,size-offset), data=pages[page];
      positions.set(data.subarray(0,length),offset);
      for(let i=offset/3,j=pageSize;i<(offset+length)/3;i+=4,j+=3) {
        indices[k++]=i; indices[k++]=i+1; indices[k++]=i+2;
        indices[k++]=i; indices[k++]=i+2; indices[k++]=i+3;
        const v=i*3;
        rgb[v]=rgb[v+3]=rgb[v+6]=rgb[v+9]=data[j];
        rgb[v+1]=rgb[v+4]=rgb[v+7]=rgb[v+10]=data[j+1];
        rgb[v+2]=rgb[v+5]=rgb[v+8]=rgb[v+11]=data[j+2];
      }
    }
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    if(uv) {
      const coords=new Float32Array(count*2);
      for(let i=0,j=0;i<uv.length;i+=2,j+=8) {
        coords[j+2]=coords[j+4]=uv[i];
        coords[j+5]=coords[j+7]=uv[i+1];
      }
      g.setAttribute('uv',new T.BufferAttribute(coords,2));
    }
    g.setIndex(new T.BufferAttribute(indices,1));
    // The unlit terminal light batch uses vertex colour alone.
    if(!material.isMeshBasicMaterial)normals(g,T);
    // Terminal callbacks can outlive construction. The attributes now
    // own copies, so release the staging arrays for single-use batches.
    if(resetOnFinish) {
      size=pages.length=0;
      if(uv)uv.length=0;
    }
    const m=new T.Mesh(g,material);
    m.receiveShadow=true;
    root.add(m);
    return m;
  }
  return {quad,finish,get count(){return size/3;}};
}

// Each face owns its four vertices. Accumulate the two indexed triangles
// at the diagonal endpoints, even for non-planar corners on curved roofs.
function normals(g,T) {
  const p=g.attributes.position.array,n=new Float32Array(p.length);
  function face(a,b,c) {
    const x=p[c]-p[b],y=p[c+1]-p[b+1],z=p[c+2]-p[b+2];
    const u=p[a]-p[b],v=p[a+1]-p[b+1],w=p[a+2]-p[b+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    n[a]+=nx; n[a+1]+=ny; n[a+2]+=nz;
    n[b]+=nx; n[b+1]+=ny; n[b+2]+=nz;
    n[c]+=nx; n[c+1]+=ny; n[c+2]+=nz;
  }
  for(let i=0;i<p.length;i+=12) {
    // Upright walls, railings and window frames have two equal triangle
    // normals. Round once at attribute precision before normalizing.
    if(p[i]===p[i+9] && p[i+2]===p[i+11] && p[i+3]===p[i+6] &&
       p[i+5]===p[i+8] && p[i+1]===p[i+4] && p[i+7]===p[i+10]) {
      const h=p[i+7]-p[i+1];
      const x=Math.fround(h*(p[i+2]-p[i+5]))||0,z=Math.fround(h*(p[i+3]-p[i]))||0;
      const inv=1/(Math.sqrt(x*x+z*z)||1);
      n[i]=n[i+3]=n[i+6]=n[i+9]=x*inv;
      n[i+2]=n[i+5]=n[i+8]=n[i+11]=z*inv;
      continue;
    }
    // Both halves of a horizontal panel point straight up or down.
    // Check each winding: folded and zero-area triangles need the fallback.
    if(p[i+1]===p[i+4] && p[i+1]===p[i+7] && p[i+1]===p[i+10]) {
      const dx=p[i+6]-p[i],dz=p[i+8]-p[i+2];
      const a=(p[i+5]-p[i+2])*dx-(p[i+3]-p[i])*dz;
      const b=dz*(p[i+9]-p[i])-dx*(p[i+11]-p[i+2]);
      if(a*b>0) {
        n[i+1]=n[i+4]=n[i+7]=n[i+10]=a>0?1:-1;
        continue;
      }
    }
    face(i,i+3,i+6);
    face(i,i+6,i+9);
    for(let j=i;j<i+12;j+=3) {
      const x=n[j],y=n[j+1],z=n[j+2],inv=1/(Math.sqrt(x*x+y*y+z*z)||1);
      n[j]=x*inv;n[j+1]=y*inv;n[j+2]=z*inv;
    }
  }
  g.setAttribute('normal',new T.BufferAttribute(n,3));
}
