import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dayOf, departures } from '../public/traffic-ext/bus-net.js';
import { directLeg, villageLinks } from '../scripts/journey/village-links.mjs';
import { generate } from '../scripts/journey/village-bake.mjs';
import { regions, urls } from '../public/app-ext/regional/district/village-index.js';
import { validate } from '../public/app-ext/regional/district/village-service.js';
import { destinations, journeys, localities } from '../public/app-ext/regional/district/rural-service.js';

const read = url=>JSON.parse(readFileSync(url));
const pin = s=>[s.name,Math.round(s.x),Math.round(s.z)];
const key = (area,town,name)=>[area,town,name].join('|');
const village = c=>key(c.area,c.local.split('|')[2],c.name);
const id = ([a,b])=>a+'>'+b;

test('Cross-district calls, repeated labels, detours and passing the terminus are not direct services',()=>{
  const route = {turn:2,stops:[{name:'A',i:0,x:0,z:0},{name:'B',i:1},{name:'C',i:2,x:2000,z:0}]};
  const a = {area:'A',key:'left',stop:route.stops[0],length:0};
  const b = {area:'A',key:'right',stop:route.stops[2],length:2400};
  assert.ok(directLeg(route,a,b));
  assert.equal(directLeg(route,b,a),false);
  for (const patch of [{area:'B'},{key:'left'},{length:8001},{stop:{...b.stop,x:999}}]) {
    assert.equal(directLeg(route,a,{...b,...patch}),false);
  }
  assert.equal(directLeg({...route,turn:1},a,b),false);
  for (const name of ['A','C']) {
    route.stops[1].name = name;
    assert.equal(directLeg(route,a,b),false);
  }
});

test('A repeated terminal splits a ride even with an absent or unrelated turn',()=>{
  const stops = ['T','A','T','B','Z'].map((name,i)=>({name,i,x:i*1000,z:0}));
  const route = {turn:0,stops};
  const a = {area:'D',key:'a',stop:stops[1],length:1000};
  const b = {area:'D',key:'b',stop:stops[3],length:3000};
  assert.ok(directLeg(route,a,b)); // Different platform, same label.
  stops[2].x = stops[0].x;
  assert.equal(directLeg(route,a,b),false);
  assert.equal(directLeg({...route,turn:1},a,b),false);
  assert.ok(directLeg(route,a,{...b,stop:stops[2],length:2000}));
  stops[2] = {...stops[4],i:2};
  assert.equal(directLeg(route,a,b),false);
});

test('All documented directions are accessible from either endpoint without inventing a return bus',()=>{
  const links = villageLinks();
  const expected = new Set(), daysByPair = new Map();
  for (const {route,start,end,days,next,count} of links) {
    const i = start.stop.i, j = end.stop.i;
    assert.equal(route.est,0);
    assert.equal(route.stops[i],start.stop);
    assert.equal(route.stops[j],end.stop);
    assert.equal(route.stops[i+1],next);
    assert.ok(i<j && !(i<route.turn && route.turn<j));
    assert.equal(j-i,count);
    assert.equal(start.area,end.area);
    for (const [d,bit] of [[1,1],[6,2],[0,4]]) {
      assert.equal(!!(days&bit),departures(dayOf(route,d)).length>0);
    }
    const pair = id([village(start),village(end)]);
    daysByPair.set(pair,(daysByPair.get(pair)??0)|days);
    expected.add(JSON.stringify([pair,route.no,days,pin(start.stop),pin(end.stop),pin(next),count]));
  }
  for (const [route,breaks] of [
    ['yeoju:240000076',[23]],['yangpyeong:240000092',[26,27,51,52]],
    ['yangpyeong:240000111',[18,19]],['yangpyeong:240000164',[46]]
  ]) {
    const remaining = links.filter(l=>l.route.id===route);
    assert.ok(remaining.length);
    for (const i of breaks) assert.ok(!remaining.some(l=>l.start.stop.i<i && i<l.end.stop.i));
  }
  const {files,source} = generate(links);
  assert.equal(source,readFileSync(new URL('../public/app-ext/regional/district/village-index.js',import.meta.url),'utf8'));
  assert.deepEqual(readdirSync(new URL('../public/data/village-rides/',import.meta.url)).sort(),[...files.keys()].sort());
  assert.equal(urls.length,files.size);
  const packs = urls.map(url=>{
    const text = readFileSync(url,'utf8');
    assert.equal(text,files.get(url.pathname.split('/').at(-1)));
    assert.ok(Buffer.byteLength(text)<=24000 && gzipSync(text).length<=11000);
    return JSON.parse(text);
  });
  const covered = [new Set(),new Set()], towns = new Set(), names = new Set();
  for (const [area,entries] of regions) for (const [town,file] of entries) {
    const pack = validate(packs[file],area,town);
    const [,offset,n] = pack.towns.find(row=>row[0]===town);
    towns.add(area+'|'+town);
    for (let index=offset;index<offset+n;index++) {
      const [name,first,count] = pack.names[index];
      const here = key(area,town,name);
      names.add(here);
      for (const [h,out,line,a,b,next,,steps] of pack.legs.slice(first,first+count)) {
        const [label,,,,otherTown] = pack.targets[h];
        const other = key(area,otherTown,label);
        const pair = id(out?[here,other]:[other,here]);
        const [no,days] = pack.lines[line];
        const row = JSON.stringify([pair,no,days,pack.stops[a],pack.stops[b],pack.stops[next],steps]);
        assert.ok(!covered[out].has(row),'Duplicate displayed ride '+row);
        covered[out].add(row);
      }
      for (const day of [1,2,4]) {
        const state = {pack,town,index,day,strict:false,kind:null,pairs:false};
        const trips = journeys(state);
        assert.equal(localities(state).some(v=>v.id===index),!!trips.length);
        const choices = destinations(state);
        assert.equal(choices.length,new Set(trips.map(t=>t.leg[0])).size);
        for (const {id:h,both} of choices) {
          const [label,,,,otherTown] = pack.targets[h], other = key(area,otherTown,label);
          const outward = !!(daysByPair.get(id([here,other]))&day);
          const inward = !!(daysByPair.get(id([other,here]))&day);
          assert.equal(both,outward && inward);
          const chosen = journeys({...state,target:h});
          assert.equal(chosen.some(t=>!!t.out),outward);
          assert.equal(chosen.some(t=>!t.out),inward);
          assert.equal(!!journeys({...state,pairs:true,target:h}).length,both);
        }
      }
    }
  }
  assert.deepEqual(covered[0],expected);
  assert.deepEqual(covered[1],expected);
  assert.ok(daysByPair.size>=3094 && towns.size>=127 && names.size>=797);
  assert.ok(links.length>=5156 && new Set(links.map(l=>l.route.id)).size>=447);
  assert.ok(daysByPair.has('경기 양평군|양동면|단석2리>경기 양평군|지평면|일신3리'));
  const jeju = links.filter(l=>l.route.no==='732-1' && l.start.area==='제주 서귀포시');
  for (const [from,to] of [['세화3리','성읍신문화마을'],['성읍신문화마을','세화3리']]) {
    assert.ok(jeju.some(l=>l.start.name===from && l.end.name===to && l.count===14 && l.days===7));
  }
  assert.ok(daysByPair.has('경남 창녕군|창녕읍|하리>경남 창녕군|고암면|상월마을'));
});

test('Reject incompatible hub packs, corrupt indices, fabricated walking legs and estimated departures',()=>{
  const [area,[[town,file]]] = regions[0];
  const good = read(urls[file]);
  assert.throws(()=>validate(good,'서울',town));
  assert.throws(()=>validate(good,area,'없는면'));
  for (const mutate of [
    p=>p.v++,p=>p.names[0][1]++,p=>p.towns[0][2]++,p=>p.targets[0][3]=2,
    p=>p.targets[0][4]='',p=>p.stops[0][1]=Infinity,p=>p.lines[0][1]=0,p=>p.lines[0][2]=1,
    p=>p.legs[0][0]=p.targets.length,p=>p.legs[0][5]=-1,p=>p.legs[0][6]=1,p=>p.legs[0][7]=101
  ]) {
    const data = structuredClone(good);
    mutate(data);
    assert.throws(()=>validate(data,area,town));
  }
});
