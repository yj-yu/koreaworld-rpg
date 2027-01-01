import { channels, equals, sum, validVector } from './spectra.js';

// Power is counted in dimmer steps. Per-step contributions may vary
// by fixture. The two units are kept separate on the desk.
const lamps = {
  R: [1, 0, 0], G: [0, 1, 0], B: [0, 0, 1],
  Y: [1, 1, 0], C: [0, 1, 1], M: [1, 0, 1], W: [1, 1, 1],
  A: [2, 1, 0], V: [1, 0, 2], T: [0, 2, 1]
};

const cues = [
  {
    title: ['커튼이 열리기 전에', 'Before the curtain'],
    clue: ['R, G, B를 하나씩 바꿔 두 원 아래의 숫자를 맞추세요.',
      'Adjust R, G and B one at a time to match the numbers under the circles.'],
    bank: 'RGB', initial: [3, 0, 1], goal: [3, 2, 0], budget: 8, limit: 4
  },
  {
    title: ['하얀 무대', 'A white stage'],
    clue: ['세 성분이 같은 세기로 섞이면 흰빛이나 회색빛이 돼요.',
      'Equal amounts of all three components produce a neutral grey or white.'],
    bank: 'RGB', initial: [4, 0, 2], goal: [3, 3, 3], budget: 9, limit: 4
  },
  {
    title: ['달빛 아래 두 줄기', 'Two beams in moonlight'],
    clue: ['C 조명은 G와 B를 함께 올려요. 두 숫자의 차이는 B 조명으로 바꾸세요.',
      'Lamp C raises G and B together. Change their difference using lamp B.'],
    bank: 'RCB', initial: [2, 1, 3], goal: [1, 3, 4], budget: 6, limit: 4
  },
  {
    title: ['앙코르의 세 화음', 'Encore in three parts'],
    clue: ['두 성분씩 묶였어요. B가 부족하면 C나 M으로 올릴 수 있어요.',
      'Each lamp carries two components. C and M can both add blue.'],
    bank: 'YCM', initial: [1, 0, 4], goal: [4, 5, 3], budget: 7, limit: 4
  },
  {
    title: ['무대 뒤의 노을', 'Sunset backstage'],
    clue: ['A를 한 칸 올리면 R은 두 칸, G는 한 칸 늘어요. 남은 전력도 살피세요.',
      'One A step adds two red units and one green. Watch the remaining power too.'],
    bank: 'AGBC', initial: [1, 2, 3, 1], goal: [6, 5, 3], budget: 7, limit: 4
  },
  {
    title: ['보랏빛 물결', 'Violet tide'],
    clue: ['V와 T는 한 번에 세 눈금의 빛을 더해요. 전력이 부족하면 다른 조명을 먼저 낮추세요.',
      'V and T each add three units of light. Lower another lamp first if the power runs out.'],
    bank: 'VTRG', initial: [1, 1, 2, 3], goal: [4, 5, 8], budget: 7, limit: 4
  },
  {
    title: ['한정된 전력', 'The power limit'],
    clue: ['흰 조명 W는 세 성분을 동시에 올려요. 가장 작은 목표값보다 많이 올릴 수는 없어요.',
      'White lamp W raises all three channels. It cannot exceed the smallest target value.'],
    bank: 'YCMWR', initial: [2, 0, 2, 1, 3], goal: [7, 6, 5], budget: 8, limit: 4
  },
  {
    title: ['마지막 불빛까지', 'Every last light'],
    clue: ['밝기와 전력을 함께 맞춰야 해요. 출력이 큰 조명과 미세 조정용 조명을 구분해 보세요.',
      'Balance intensity against power. Identify the strong lamps and the ones that can fine-tune the result.'],
    bank: 'AVTYCB', initial: [0, 1, 2, 1, 2, 2], goal: [7, 8, 6], budget: 8, limit: 4
  }
];

export function setup(level) {
  const cue = cues[level];
  const bank = [...cue.bank].map(id => ({ id, rgb: lamps[id] }));
  // Fixed exposure across the cue, including the most intense legal mix.
  const full = Math.max(...channels.map((_, channel) => {
    const weights = bank.flatMap(item => Array(cue.limit).fill(item.rgb[channel]));
    return sum(weights.sort((a, b) => b - a).slice(0, cue.budget));
  }));
  return { ...cue, bank, full };
}

export function valid(stage, state) {
  return validVector(state, stage.bank.length) &&
    state.every(n => n >= 0 && n <= stage.limit) && sum(state) <= stage.budget;
}

export function output(stage, state) {
  return channels.map((_, c) => sum(stage.bank.map((lamp, i) => lamp.rgb[c] * state[i])));
}

export function won(stage, state) {
  return equals(output(stage, state), stage.goal);
}

export function shift(stage, state, key) {
  if (typeof key !== 'string' || !/^[0-5][+-]$/.test(key)) return null;
  const index = Number(key[0]);
  if (index >= state.length) return null;
  const copy = state.slice();
  copy[index] += key[1] === '+' ? 1 : -1;
  return valid(stage, copy) ? copy : null;
}

// Enumerate integer dimmer settings below the power cap. A partial
// colour that overshoots any target cannot be repaired by adding light.
export function solve(stage, state) {
  const setting = [];
  let best = null;
  function search(i, remaining, power, distance) {
    if (best && distance > best.distance) return;
    if (i === state.length) {
      if (remaining.every(n => n === 0) &&
          (!best || distance < best.distance || power > best.power)) {
        best = { setting: setting.slice(), distance, power };
      }
      return;
    }
    const rgb = stage.bank[i].rgb;
    for (let n = 0; n <= Math.min(stage.limit, power); n++) {
      const rest = remaining.map((value, c) => value - n * rgb[c]);
      if (rest.some(value => value < 0)) break;
      setting[i] = n;
      search(i + 1, rest, power - n, distance + Math.abs(state[i] - n));
    }
  }
  search(0, stage.goal, stage.budget, 0);
  if (!best) return null;
  // Free the required power before asking for a brighter lamp.
  const less = [], more = [];
  for (let i = 0; i < state.length; i++) {
    const delta = best.setting[i] - state[i];
    for (let step = 0; step < Math.abs(delta); step++) {
      if (delta < 0) less.push(i + '-');
      else more.push(i + '+');
    }
  }
  return less.concat(more);
}
