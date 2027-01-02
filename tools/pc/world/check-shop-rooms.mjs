import assert from 'node:assert/strict';

// Independently walk the encoded cuts from the left end of the source
// quad to the right. A match of two calls to the same cutter would miss
// a reversed wall, a lost bay or a wrong trade at a parity change.
export function checkShopRooms(mesh,source,rooms,tx,tz) {
  const {uv,idx,pos,col}=source;
  assert.equal(mesh.toString('ascii',0,4),'KWM1');
  const count=mesh.readUInt32LE(4),indices=mesh.readUInt32LE(8);
  assert.equal(mesh.readUInt32LE(12),14);
  assert.equal(count%4,0);
  assert.equal(indices,count/4*6);
  assert.equal(mesh.length,16+56*count+indices*4);
  const read=(i,k)=>mesh.readFloatLE(16+i*56+k*4);
  let next=0,matched=0;
  for(let v=0;v<pos.length/3;v+=4) {
    const u=uv[2*v],end=uv[2*v+2];
    assert.ok(Number.isInteger(u) && Number.isInteger(end) && end>u);
    for(let start=u;start<end;) {
      assert.ok(next+4<=count);
      const bound=read(next+1,6),trade=read(next,9)-2;
      assert.ok(Number.isInteger(bound) && bound>start && bound<=end);
      assert.ok(Number.isInteger(trade) && trade>=0 && trade<=255);
      for(let j=0;j<4;j++) {
        const src=v+j,i=next+j,at=read(i,6),block=read(i,8);
        assert.equal(at,j===0 || j===3?start:bound);
        assert.equal(block,Math.floor(uv[2*src+1]/512));
        assert.equal(read(i,7)+block*512+16,uv[2*src+1]);
        assert.equal(read(i,9),2+trade);
        const t=(at-u)/(end-u);
        const xyz=k=>pos[3*v+k]+(pos[3*v+3+k]-pos[3*v+k])*t;
        // Two float32 conversions, first to tile metres and then to centimetres.
        assert.ok(Math.abs(read(i,0)+(xyz(2)-tz*1000)*100)<.025);
        assert.ok(Math.abs(read(i,1)-(xyz(0)-tx*1000)*100)<.025);
        assert.ok(Math.abs(read(i,2)-pos[3*src+1]*100)<.025);
        for(let c=0;c<3;c++) assert.equal(read(i,10+c),col[3*src+c]);
      }
      for(let j=0;j<6;j++)
        assert.equal(mesh.readUInt32LE(16+count*56+(next*1.5+j)*4)-next,idx[v*1.5+j]-v);
      for(let bay=start;bay<bound;bay++) {
        // Match shop.1.1.glsl, which derives the source bay from the
        // negative address in vColor.r, independent of the cut geometry.
        const j=bay+Math.round(rooms[v*3])+1;
        const expected=j>=0 && j<10 && rooms[v*3]<-.5 ? (rooms[v*3+1+Math.floor(j/5)]>>((j%5)*4))&15 : 0;
        const actual=(trade>>((bay&1)*4))&15;
        assert.equal(actual,expected);
        if (actual) matched++;
      }
      start=bound;
      next+=4;
    }
  }
  assert.equal(next,count);
  return matched;
}
