import { depthAt, flooded, forecastFlood, waterAfter, waiting } from './high-water.js';

export function countFriends(block, state, t) {
  const total = block.flood.animals.length;
  const safe = total - waiting(block, state.found).length;
  return t('friendCount') + ' ' + safe + ' / ' + total;
}

export function riverPin(block, state, pad, parts, t) {
  const { switchAt, boat, animals } = block.flood;
  const index = animals.findIndex(c => c.at === pad.id);
  let icon = '';
  if (index >= 0) {
    const safe = !!(state.found & (1 << index));
    parts.push(t(animals[index].kind), safe ? t('onBoard') : t('signal'));
    icon = safe ? '✓' : '♥';
  }
  if (switchAt === pad.id && !state.used) {
    icon = '↓';
    parts.push(t('pumpAt'));
  }
  if (boat === pad.id) {
    parts.push(t('boatAt'));
    icon = '★';
  }
  if (flooded(pad, waterAfter(block, state))) parts.push(t('warningRise'));
  return icon;
}

export function actionHere(block, state) {
  const { switchAt, boat, animals } = block.flood;
  if (switchAt === state.at && !state.used) return 'drainWater';
  if (boat === state.at) return 'boardBoat';
  const i = animals.findIndex(a => a.at === state.at);
  return i >= 0 && !(state.found & (1 << i)) ? 'signal' : null;
}

export function riverPanel(block, state, task, t, append, label) {
  const { boat, animals, switchAt, duration } = block.flood;
  const place = id => {
    const p = block.byId.get(id);
    return (block.pads.indexOf(p) + 1) + ' ' + label(p);
  };
  const level = cm => cm < 0 ? t('dryBed') : cm + ' cm';
  const now = depthAt(block, state.turn, state.pump);
  const future = waterAfter(block, state);
  append(task, 'strong', t('riverLevel') + ' / ' + level(now));
  append(task, 'div', t('nextRise') + ' / ' + level(future));
  if (!state.result && flooded(block.byId.get(state.at), future)) append(task, 'small', t('warningRise'));
  for (const [i, a] of animals.entries()) {
    const saved = !!(state.found & (1 << i));
    const row = append(task, 'div', '', 'ac-passenger');
    append(row, 'b', (saved ? '✓ ' : '♥ ') + t(a.kind) + ' / ' + place(a.at));
    if (saved) continue;
    const facts = [t('appears') + ' ' + (a.from + 1)];
    if (a.shy) facts.push(t('shy'));
    append(row, 'div', facts.join(' / '));
    const time = forecastFlood(block, state, block.byId.get(a.at));
    if (time !== null) append(row, 'small', t('perchTime') + ' ' + time);
  }
  append(task, 'div', '★ ' + t('boatAt') + ' / ' + place(boat));
  if (!state.used) {
    append(task, 'div', '↓ ' + t('pumpAt') + ' / ' + place(switchAt));
    append(task, 'small', t('pumpLength') + ' ' + duration + ' / −' + block.flood.relief + ' cm');
  } else append(task, 'small', state.pump ? t('pumpLeft') + ' ' + state.pump : t('noBattery'));
}
