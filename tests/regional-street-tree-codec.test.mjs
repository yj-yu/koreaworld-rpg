import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHUNK, SQUARE, TILE, decodeTrees } from '../public/props/regional-trees/codec.js';
import { createTiles } from '../scripts/lib/regional-trees/tiles.mjs';

test('every published cell, including bare and unsurveyed neighbours, keeps its species',()=>{
  const root = 'public/data/regional-street-trees/';
  const { tiles } = JSON.parse(readFileSync(root+'index.json'));
  let cells = 0, chunks = 0;
  for (const id of tiles) {
    const b = readFileSync(root+id+'.bin');
    const lookup = decodeTrees(Uint8Array.from(b).buffer);
    const [x,z] = id.split('_').map(Number);
    const expected = new Int8Array(400);
    let p = 8;
    for (let left=b.readUInt16LE(6); left>0; left--) {
      const chunk = b.readUInt16LE(p), count = b.readUInt16LE(p+2);
      p+=4;
      expected.fill(-1);
      for (let i=0; i<count; i++,p+=2) {
        const entry = b.readUInt16LE(p);
        const code = entry%8;
        expected[Math.floor(entry/8)] = code===7 ? 0 : code;
      }
      const west = x*TILE + (chunk%32)*CHUNK;
      const north = z*TILE + Math.floor(chunk/32)*CHUNK;
      for (let j=0;j<400;j++) {
        const code = lookup(west+(j%20)*SQUARE,north+Math.floor(j/20)*SQUARE);
        if (code!==expected[j]) assert.fail(id+' chunk '+chunk+' square '+j);
      }
      cells+=count;
      chunks++;
    }
    assert.equal(p,b.length);
  }
  console.log({tiles:tiles.length,chunks,cells,checked:chunks*400});
});

test('slot boundaries and paired squares work on short and dense survey tiles',()=>{
  for (const n of [1,5,6,255,256,1024]) {
    const tiles = createTiles();
    for (let i=0;i<n;i++) {
      const x = (i%32)*CHUNK, z = Math.floor(i/32)*CHUNK;
      tiles.add({x,z,code:1+i%5});
      tiles.add({x:x+25,z,code:7});
    }
    const bytes = Uint8Array.from(tiles.pack().get('0_0'));
    const lookup = decodeTrees(bytes.buffer);
    for (let i=0;i<n;i++) {
      const x = (i%32)*CHUNK, z = Math.floor(i/32)*CHUNK;
      assert.equal(lookup(x,z),1+i%5);
      assert.equal(lookup(x+25,z),0);
      assert.equal(lookup(x+50,z),-1);
    }
    assert.equal(decodeTrees(bytes.buffer.slice(0,-1)),null);
  }
});

test('duplicates, invalid species, invalid squares and trailing bytes do not create trees',()=>{
  const tiles = createTiles();
  tiles.add({x:1,z:1,code:1});
  tiles.add({x:26,z:1,code:2});
  const bytes = Uint8Array.from(tiles.pack().get('0_0'));
  for (const value of [2,8,14,400*8+2]) {
    const copy = bytes.slice();
    new DataView(copy.buffer).setUint16(14,value,true);
    assert.equal(decodeTrees(copy.buffer),null);
  }
  assert.equal(decodeTrees(Uint8Array.from([...bytes,0]).buffer),null);
});
