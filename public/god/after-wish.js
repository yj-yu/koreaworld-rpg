// Loaded by the letter or a diary with an answer. No background listener, navigation or timer.
import { gameDay, dayLabel } from '../lib/game-day.js';
import { activities, followUp, reflection, reusableCatalog } from './prayer.js';

const L = s => globalThis.__i18n?.tr?.(s) ?? s;
const places = {
  cook:'집 부엌으로', family:'집에서 한 상 차리기', nap:'집 침대로', water:'집 냉장고로', snack:'집 냉장고로',
  shower:'집 욕실로', read:'집에서 책 펼치기', flash:'동네 두 컷', talk:'말 걸러 가기',
  fit:'헬스장 길 안내', song:'노래방 길 안내',
};

// The reply and diary often open back to back. Borrow the same decoded
// text while it still exists. Closing both leaves no strong reference.
let recent;
export async function letters(signal) {
  if (signal.aborted) throw signal.reason;
  const hit = recent?.deref();
  if (hit) return hit;
  const response = await fetch(new URL('data/god/prayers.json', document.baseURI), { signal });
  if (!response.ok) throw Error('Prayer data unavailable');
  try {
    const data = await response.json();
    if (!signal.aborted && typeof WeakRef === 'function' && reusableCatalog(data)) recent = new WeakRef(data);
    return data;
  } catch (err) {
    if (!signal.aborted) dispatchEvent(new Event('koop:skew'));
    throw err;
  }
}

// An invitation is not a completed action. Walk up to the furniture or open the
// real conversation, camera or route. Never speak, pay or accept on someone's behalf.
export function invitation(game, answer, leave) {
  const k = answer.activity, body = game.npc.life, n = body.n, today = gameDay();
  const current = () => game.npc.life === body && body.n === n && gameDay() === today;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'follow';
  button.textContent = L(places[k]) + ' →';
  button.title = L(activities[k]);
  const tell = text => { if (current()) game.toast?.(L(text)); };
  button.onclick = async () => {
    if (!current() || !button.isConnected || button.disabled) return;
    button.disabled = true;
    leave();
    try {
      if (k === 'talk') {
        const friend = n.rel?.find(([u, kind]) => kind === 'f' && u !== n.uuid && game.npc.who?.(u));
        const opened = await game.openNpc?.(friend?.[0]);
        if (opened === false) tell('동네 시민을 불러오지 못했어요.');
      } else if (k === 'flash') {
        const duo = document.querySelector('#god-wish .duo');
        if (duo) duo.click();
        else tell('걸을 때 소원에서 동네 두 컷을 열어 보세요.');
      } else if (k === 'song' || k === 'fit') {
        const shop = await game.ensureInteract?.();
        if (!current()) return;
        const dest = shop?.findOpenShop?.(k === 'song' ? 'kara' : 'gym');
        if (!dest) return tell(k === 'song' ? '근처에 이용할 수 있는 노래방이 없어요. 집에 마이크가 있다면 노래 연습도 좋아요.' :
          '근처에 이용할 수 있는 헬스장이 없어요. 집에 러닝머신이 있다면 달려 보세요.');
        const phone = await game.phone();
        if (!current()) return;
        if (phone.nav || phone.trip) return tell('지금 이동이나 길 안내가 끝나면 다시 시도해 주세요.');
        phone.setNav(dest);
      } else {
        if (!await game.enterHome() || !current()) return;
        const home = game.home;
        const target = k === 'family' ? home.room.meal ? 'eatHome' : 'cook' :
          k === 'shower' && home.uses().has('bath') ? 'bath' : k;
        if (k === 'family' && !home.fam().length) return tell('지금은 집에 식구가 없어요. 다들 돌아오면 같이 먹어요.');
        const ok = await home.approach(target, current, k === 'family');
        if (!ok && home.active) tell(activities[k]);
      }
    } catch { tell('지금은 이어 갈 수 없어요. 일기에서 다시 해 보세요.'); }
  };
  return button;
}

export function when(memory) {
  const sky = memory.sky === 'rain' ? '비' : memory.sky === 'snow' ? '눈' : '';
  return [dayLabel(memory.date), memory.time, sky && L(sky)].filter(Boolean).join('  ');
}

export function caption(memory) {
  return L(memory.count === 1 ? '기적이 생각난 순간' : memory.count === 2 ? '또 한 번 해 봤다' : '이제는 익숙한 내 일상');
}

// A small illustration, drawn only on the open page. Use the light and weather
// of the remembered hour, even when reading the diary another day.
function windowView(sky, day) {
  const weather = sky === 'snow'
    ? '<path d="M7 15h0m12 8h0m6-16h0m9 23h0m5-16h0m14 9h0m7-15h0m15 16h0m12-9h0m12 9h0M10 36h0m44 2h0m28-6h0m9 9h0" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'
    : sky === 'rain' ? '<path d="M10 8l-3 7m10 11-3 7M28 1l-4 9m14 11-3 7M51 7l-3 7m12 12-4 10M71 2l-3 7m13 16-3 7M94 10l-3 7m12 16-3 7" stroke="#def6ff" stroke-width="1.3" opacity=".75"/>'
    : '<circle cx="73" cy="17" r="10" fill="#fff1b5"/>';
  return `<svg viewBox="0 0 108 62" aria-hidden="true">
    <defs><linearGradient id="lf-twilight" x2="0" y2="1">
      <stop stop-color="${day ? '#4b94bd' : '#192542'}"/><stop offset=".8" stop-color="${day ? '#fff1c1' : '#ac85a1'}"/>
    </linearGradient></defs>
    <path fill="url(#lf-twilight)" d="M0 0H108V62H0Z"/>
    <path fill="#294964" d="M0 29L9 26L20 31L33 24L45 31L52 29L72 40L95 27L108 22V62H0Z"/>
    <path fill="#153049" d="M48 62V37H63V33H75V44H80V26H89V21H98V46H108V62Z"/>
    <path d="M55 41h4m7-3h4m-5 5h4m15-12h3m0 4h-3m7-8h4m0 11h-3m9 12h3" stroke="${day ? '#99bdc6' : '#ffdb85'}" stroke-width="2.3"/>
    <path fill="#0b1a2d" d="M0 33Q15 35 28 23Q42 36 61 32L57 37L48 38V58H108V62H0Z"/>
    <path d="M0 33Q15 35 28 23Q42 36 61 32" stroke="${sky === 'snow' ? '#fff' : '#e4b684'}" stroke-width="1.8" fill="none"/>
    <path fill="${day ? '#cbe4e9' : '#ffd88b'}" d="M9 40H26V53H9ZM29 40H42V53H29Z"/>
    <path d="M15 40V53M21 40V53M35 40V53M9 46H42" stroke="#162236" stroke-width="1.5"/>
    ${weather}
  </svg>`;
}

export async function diary(root, game, close, signal) {
  const day = gameDay(), state = game.life.state, owner = game.npc?.life;
  const data = await letters(signal);
  if (signal.aborted || !root.isConnected || !owner?.n || game.npc?.life !== owner || gameDay() !== day) return;
  const { memory, pending } = followUp(data, state, day);
  const line = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  if (memory) {
    const entry = document.createElement('section');
    entry.className = 'lf-keepsake';
    const hour = Number(memory.time.slice(0,2)), light = hour >= 6 && hour < 18;
    entry.classList.toggle('day', light);
    entry.innerHTML = windowView(memory.sky, light);
    entry.append(line('strong', caption(memory)), line('small', when(memory)),
      line('p', L(reflection(memory))), line('small', L(memory.answer.power)));
    root.append(entry);
  }
  if (pending) {
    const idea = document.createElement('div');
    idea.className = 'lf-next';
    idea.append(line('p', L(pending.tomorrow)), invitation(game, pending, close));
    root.append(idea);
  }
}
