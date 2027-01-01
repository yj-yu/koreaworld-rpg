import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tours, clock, schedule } from '../public/journey/regional-pass/desks/volunteer/lockers/shifts.js';
import {
  board, footprint, dimensions, options, preview, ledger, blockers, canLift
} from '../public/journey/regional-pass/desks/volunteer/lockers/floor.js';
import {
  open, advance, queue, result, score, check
} from '../public/journey/regional-pass/desks/volunteer/lockers/service.js';
import { start } from '../public/journey/regional-pass/desks/volunteer/lockers/index.js';

const desk = { summer:[540,1080], winter:[590,1050], day:'2026-04-07', name:'Office' };
const stages = tours.flatMap(t => t.stages);
const wait = { type:'wait' };
const at = (x,y,turn=false) => ({ x,y,turn });

// Letter, destination cell, optional rotation. A single letter is a return.
const paths = [
  'KB1 LA1 L K',
  'KA1 LA3r K L',
  'LB1 KA1 MA2 K M L',
  'KB3 LA1 MA3 L M K',
  'KB1 LA1 MA2 M LA3 K L',
  'KB3 LB1 MA1 M L NA1 N K',
  'LB1 MB4 KA1 NA4 K N L M',
  'KC1 MB1 LA1 NA2 N L M K',
  'KA1r LB2 MA2 NA4 M OA2 O N L K'
];

function command(s,code) {
  const [id,row,col,rotate] = code;
  const bag = s.bags.find(b => b.id === id);
  return row ? {
    id,
    type:bag.pose ? 'move' : 'store',
    pose:at(Number(col)-1,row.charCodeAt(0)-65,rotate === 'r')
  } : { id, type:'claim', seal:bag.seal };
}

test('every room has a full handoff path without altering the register',() => {
  const baseline = structuredClone(desk);
  const reports = [];
  assert.equal(paths.length,stages.length);
  for (const [i,stage] of stages.entries()) {
    const initial = open(stage,desk);
    const replay = [];
    let state = initial;
    for (const code of paths[i].split(' ')) {
      const move = command(state,code);
      const before = structuredClone(state);
      assert.equal(check(state,move),undefined,stage.name[1]+' / '+code+' / '+check(state,move));
      const next = advance(state,move);
      assert.deepEqual(state,before);
      assert.equal(next.now,state.now+1);
      assert.equal(next.log.length,next.now);
      assert.ok(board(next).size <= stage.depth*stage.width);
      replay.push(move);
      state = next;
    }
    assert.equal(state.done,true);
    assert.equal(result(state).handed,stage.guests.length);
    assert.strictEqual(advance(state,wait),state);
    assert.deepEqual(JSON.parse(JSON.stringify(replay)).reduce(advance,initial),state);
    reports.push(result(state));
  }
  assert.deepEqual(desk,baseline);
  assert.equal(score(reports),100);
  assert.equal(reports[4].moves,1);
});

test('cell placements include rotation and reject out-of-bounds poses',() => {
  const room = { width:3,depth:2 };
  assert.deepEqual(footprint('pram',at(1,0),room),['A2','A3','B2','B3']);
  assert.deepEqual(footprint('case',at(2,0,true),room),['A3','B3']);
  assert.equal(footprint('case',at(2,0),room),null);
  assert.equal(footprint('skis',at(0,0,true),room),null);
  assert.equal(footprint('crate',at(0,0,true),room),null);
  assert.equal(footprint('tube',at(0,1),room),null);
  assert.equal(dimensions('constructor'),null);
  for (const pose of [undefined,{},at(1.5,0),at(0,-1),at(Infinity,1),at(0,0,1)]) {
    assert.equal(footprint('case',pose,room),null);
  }
});

test('a broken cell also blocks the space behind it',() => {
  const s = open(stages[3],desk);
  const pack = s.bags[2];
  assert.equal(preview(s,pack,at(0,2)).error,'path');
  assert.equal(preview(s,pack,at(0,1)).error,'taken');
  assert.deepEqual(preview(s,pack,at(0,0)).cells,['A1']);
  assert.equal(ledger(s)[1][0].occupant,'X');
  assert.equal(options(s,pack).length,7);
});

test('occupied paths cannot be reached, moved through or lifted over',() => {
  const first = open(stages[0],desk);
  const pack = advance(first,command(first,'KB1'));
  const stored = advance(pack,command(pack,'LA1'));
  assert.equal(canLift(stored,stored.bags[0]),false);
  assert.deepEqual(blockers(board(stored),'pack',at(0,1)),['L']);
  assert.equal(check(stored,command(stored,'KB2')),'trapped');
  assert.equal(check(stored,command(stored,'LA1')),'same');
  assert.equal(check(stored,command(stored,'LB1')),'taken');
  assert.equal(check(stored,command(stored,'K')),'inactive');
  const out = advance(stored,command(stored,'L'));
  assert.equal(canLift(out,out.bags[0]),true);
  assert.equal(check(out,command(out,'L')),'inactive');
  const moved = advance(out,command(out,'KA2'));
  assert.equal(moved.bags[0].stored,0);
  assert.equal(result(moved).stored,2);
  assert.equal(result(moved).moves,1);
});

test('urgent blockage is flagged and invalid actions consume no turns',() => {
  const s = open(stages[2],desk);
  const altered = { ...s,bags:s.bags.map(b => ({ ...b,collect:b.id==='L'?2:5,due:b.id==='L'?2:6 })) };
  const stored = advance(altered,command(altered,'LB1'));
  assert.deepEqual(preview(stored,stored.bags[0],at(0,0)).urgent,['L']);
  const trapped = advance(stored,command(stored,'KA1'));
  assert.equal(check(trapped,command(trapped,'L')),'trapped');
  for (const c of [null,{},command(trapped,'L'),{type:'store',id:'Q',pose:at(0,1)},
    {type:'store',id:'K',pose:at(0,1)},{type:'move',id:'K',pose:at(0,0)}]) {
    assert.strictEqual(advance(trapped,c),trapped);
  }
});

test('a wrong tag never releases a bag and a late bag remains in the room',() => {
  const s = open(stages[0],desk);
  const pack = advance(s,command(s,'KB2'));
  const both = advance(pack,command(pack,'LA1'));
  assert.equal(check(both,{type:'claim',id:'L',seal:'bad'}),'unknown');
  const wrong = advance(both,{type:'claim',id:'L',seal:both.bags[0].seal});
  assert.equal(wrong.bags[1].late,true);
  assert.equal(wrong.bags[1].handed,undefined);
  assert.equal(board(wrong).size,3);
  assert.equal(result(wrong).mistakes,1);
  assert.equal(check(wrong,command(wrong,'L')),'inactive');
  const moved = advance(wrong,command(wrong,'LA1r'));
  assert.ok(moved.bags[1].late);
  const final = advance(moved,command(moved,'K'));
  assert.equal(final.done,true);
  assert.equal(result(final).handed,1);
  assert.equal(result(final).points,5);
  assert.equal(result(final).max,12);
  assert.equal(score([result(final)]),42);
});

test('missed appointments resolve once and the queue is sorted by deadline',() => {
  const s = open(stages[2],desk);
  assert.deepEqual(queue(s).map(task => task.bag.id),['L','K']);
  const missed = advance(s,wait);
  assert.deepEqual(queue(missed).map(task => task.bag.id),['K']);
  const stored = advance(missed,command(missed,'KB1'));
  assert.equal(stored.bags[0].stored,1);
  assert.equal(stored.bags[1].refused,true);
  const finish = [wait,wait].reduce(advance,stored);
  assert.ok(finish.done);
  assert.equal(finish.log.flatMap(l => l.events).filter(e=>e.type==='refused').length,2);
  for (const stage of stages) {
    let current = open(stage,desk);
    for (let n=0;n<20 && !current.done;n++) current = advance(current,wait);
    assert.equal(current.done,true);
    assert.equal(score([result(current)]),0);
  }
});

test('registered opening, winter fallback, missing hours and translated names',() => {
  const stage = stages.at(-1);
  assert.equal(schedule(desk,stage).offset,540);
  assert.equal(schedule({...desk,summer:[470,480]},stage).offset,590);
  assert.equal(schedule({summer:[-2,480],winter:[490,1500]},stage).offset,null);
  assert.deepEqual(open(stage,desk),open(stage,{...desk,name:'Station'}));
  assert.equal(clock(540,2),'09:10');
  assert.equal(clock(null,6),'+00:30');
  assert.equal(clock(1370,9),'23:35');
  for (let day=1;day<=31;day++) {
    const {bags} = open(stage,{...desk,day});
    assert.equal(new Set(bags.map(b => b.seal)).size,bags.length);
    assert.ok(bags.every(b => /^\d{2}$/.test(b.seal)));
  }
});

function session(en) {
  let actions = [], receipt, left = false;
  const t = (ko,english) => en ? english : ko;
  function inspect(text) {
    assert.equal(typeof text,'string');
    if (en) assert.doesNotMatch(text,/[가-힣]/);
  }
  start({
    desk, route:['Museum','Park'], en, t,
    title(value) { actions = []; inspect(value); },
    note:inspect,
    action(label,click) { inspect(label); actions.push({ label,click }); },
    finish(n) { receipt = n; },
    exit() { left = true; }
  });
  function click(part) {
    assert.ok(actions.some(a => a.label === t('그만두기','Leave')));
    const button = actions.find(a => a.label.includes(part));
    assert.ok(button,'Missing '+part+' in '+actions.map(a=>a.label).join(', '));
    button.click();
  }
  return { click,t,receipt:() => receipt,left:() => left };
}

test('three complete runs in both languages through actual menu actions',() => {
  for (const en of [false,true]) {
    for (const [i,tour] of tours.entries()) {
      const { click,t,receipt } = session(en);
      click(t('보관실 사용법','How storage works'));
      click(t('근무 고르기','Choose shifts'));
      click(t(...tour.name));
      for (const [j,stage] of tour.stages.entries()) {
        click(t('예약과 사용법','Bookings and rules'));
        click(t('창구로','Back to counter'));
        click(t('5분 기다리기','Wait five minutes'));
        click(t('한 수 되돌리기','Undo last action'));
        let s = open(stage,desk);
        for (const code of paths[i*3+j].split(' ')) {
          const c = command(s,code);
          const bag = s.bags.find(b => b.id === c.id);
          if (c.type === 'claim') {
            click(t('반환 짐표 ','Claim receipt ')+bag.seal);
            click(bag.seal+' / '+bag.id);
          } else {
            if (c.type === 'move') {
              click(t('보관한 짐 옮기기','Relocate a bag'));
              click(bag.id+' ');
            } else click(t('접수 ','Store ')+bag.id);
            if (c.pose.turn) click(t('90도 돌리기','Rotate 90 degrees'));
            const info = preview(s,bag,c.pose);
            click(info.cells.join(' + '));
            if (info.urgent.length) click(t('여기에 넣기','Use this space'));
          }
          s = advance(s,c);
        }
        click(t('인계 기록','Handoff log'));
        click(t('근무 결과','Shift result'));
        if (j+1 < tour.stages.length) click(t('다음 근무','Next shift'));
      }
      assert.equal(receipt(),undefined);
      click(t('결과 기록 ','Record score ')+'100/100');
      assert.equal(receipt(),100);
    }
  }
});

test('leaving during placement never submits results',() => {
  const s = session(true);
  s.click('First shift');
  s.click('Store K');
  s.click('Leave');
  assert.equal(s.receipt(),undefined);
  assert.equal(s.left(),true);
});
