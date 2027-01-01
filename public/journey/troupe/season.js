import { plays } from './repertoire.js';
import { choreography, rehearse } from './blocking.js';

export function finale(requests) {
  return requests === 3 ? 0 : requests === 2 ? 1 : 2;
}

// A season consists of four scenes. The second is the director's choice.
// The fourth depends on requests answered up to the intermission.
export function nextScene(receipts, choice) {
  if (receipts.length === 0) return 0;
  if (receipts.length === 1) return choice === 0 || choice === 1 ? choice + 1 : null;
  if (receipts.length === 2) return 3;
  if (receipts.length === 3) return 4 + finale(receipts.filter(entry => entry.gift).length);
  return null;
}

export function review(receipts) {
  const requests = receipts.filter(entry => entry.gift).length;
  const stars = receipts.reduce((sum, item) => sum + item.stars, 0);
  const steps = receipts.reduce((sum, item) => sum + item.moves, 0);
  const complete = receipts.length === 4;
  return {
    requests, stars, steps, complete,
    ending: complete ? receipts[3].scene - 4 : null,
    encore: complete && stars === 12,
  };
}

function receipt(scene, game) {
  const { gift, moves, stars, budget } = game.status;
  return { scene, code: game.code, gift, stars, moves, budget };
}

export function performance(index) {
  if (!Number.isInteger(index) || !plays[index]) return null;
  const play = plays[index];
  const done = [];
  let branch = null;
  let active = 0;
  let game = choreography(play.scenes[active].board);
  function choose(choice) {
    if (done.length !== 1 || active !== null || (choice !== 0 && choice !== 1)) return false;
    branch = choice;
    active = nextScene(done, branch);
    game = choreography(play.scenes[active].board);
    return true;
  }
  function submit() {
    if (!game?.status.complete) return false;
    done.push(receipt(active, game));
    active = nextScene(done, branch);
    game = active === null ? null : choreography(play.scenes[active].board);
    return true;
  }
  function rewind() {
    if (done.length === 1 && branch !== null) {
      branch = active = game = null;
      return true;
    }
    const prior = done.pop();
    if (!prior) return false;
    active = prior.scene;
    game = rehearse(play.scenes[active].board, prior.code);
    return true;
  }
  function restart() {
    if (!game) return false;
    game = choreography(play.scenes[active].board);
    return true;
  }
  function encode() {
    const tag = branch == null ? '-' : String(branch);
    return ['STC1', play.id, tag, ...done.map(entry => entry.code), game?.code ?? '-'].join('/');
  }
  return {
    index, play, choose, rewind, submit, restart,
    get receipts() { return done.map(row => ({ ...row })); },
    get report() { return review(done); },
    get code() { return encode(); },
    get game() { return game; },
    get scene() { return play.scenes[active] ?? null; },
    get current() { return active; },
    get choice() { return branch; },
  };
}

export function restorePerformance(code) {
  if (typeof code !== 'string' || code.length > 510) return null;
  const [version, id, rawChoice, ...rows] = code.split('/');
  if (version !== 'STC1' || !['0', '1', '-'].includes(rawChoice) ||
      rows.length < 1 || rows.length > 5) return null;
  const run = performance(plays.findIndex(play => play.id === id));
  if (!run) return null;
  const pending = rows.pop();
  for (const row of rows) {
    if (!run.game || !row.length || row.length > 120) return null;
    for (const key of row) if (!run.game.move(key)) return null;
    if (!run.submit()) return null;
    if (run.receipts.length === 1 && rawChoice !== '-' && !run.choose(Number(rawChoice))) return null;
  }
  if (run.game) {
    for (const key of pending) if (!run.game.move(key)) return null;
  }
  return run.code === code ? run : null;
}

export function storyRecord() {
  const awards = new Map();
  function remember(run) {
    const report = run.report;
    if (!report.complete) return false;
    const key = run.play.id + '/' + report.ending;
    const best = awards.get(key);
    if (best && (best.stars > report.stars ||
      (best.stars === report.stars && best.steps <= report.steps))) return false;
    awards.set(key, { ...report, code: run.code, index: run.index });
    return true;
  }
  return {
    remember,
    get size() { return awards.size; },
    get entries() { return Array.from(awards.values(), row => ({ ...row })); },
  };
}

// Restore only performances that re-simulate successfully, so a malformed
// exported record cannot overwrite a working tour or invent an ending.
export function programme(snapshot) {
  const archive = storyRecord();
  const current = new Map();
  const errors = [];
  if (typeof snapshot === 'string' && snapshot.length <= plays.length * 4 * 512) {
    for (const line of snapshot.split('\n').slice(0, plays.length * 4)) {
      const record = restorePerformance(line.slice(1));
      if (!record) { errors.push(line); continue; }
      if (line[0] === 'A' && record.report.complete) archive.remember(record);
      else if (line[0] === 'P') current.set(record.index, record);
      else errors.push(line);
    }
  }
  return {
    archive,
    rejected: errors.length,
    resume(index) {
      if (!current.has(index)) {
        const run = performance(index);
        if (!run) return null;
        current.set(index, run);
      }
      return current.get(index);
    },
    replace(code) {
      const valid = restorePerformance(code);
      if (!valid) return null;
      current.set(valid.index, valid);
      return valid;
    },
    get snapshot() {
      const rows = [...current.values()].map(run => 'P' + run.code);
      for (const entry of archive.entries) rows.push('A' + entry.code);
      return rows.join('\n');
    },
  };
}
