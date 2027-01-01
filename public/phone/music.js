// Loaded when the music app opens. Keep the focused slider and list position
// while the stream buffers, the song changes or the player returns from a call.
import { soundtrack, tracks } from '../music/player.js';

const paths = {
  play: 'M7 4.6 19 12 7 19.4Z', pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  prev: 'M5 5h2v14H5zM19 5 8 12l11 7z', next: 'M17 5h2v14h-2zM5 5l11 7-11 7z',
  stop: 'M6 6h12v12H6Z',
  repeat: 'M4 12V9a3 3 0 0 1 3-3h12m-3-3 3 3-3 3m4 3v3a3 3 0 0 1-3 3H5m3-3-3 3 3 3',
  speaker: 'M3 9h4l5-4v14l-5-4H3Zm13 0q2.8 3 0 6m3-9q5 6 0 12',
};
const icon = id => `<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${paths[id]}" fill="${/repeat|speaker/.test(id) ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const timer = n => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
const t = s => window.__i18n?.tr?.(s) ?? s;
const art = i => `<i class="mu-art" aria-hidden="true" style="background-position:${i * 20}% center"></i>`;
const control = (id, label) => `<button type="button" data-mu=${id} aria-label="${t(label)}">${icon(id)}</button>`;
const playlist = () => tracks.map(([, name, duration, mood], i) => `<button type="button" class="mu-song" data-song="${i}">
  ${art(i)}<span><b lang="en">${name}</b><small>${mood}</small></span><time>${timer(duration)}</time></button>`).join('');
const palette = ['#a1e3c4', '#a1dafa', '#f4c994', '#ffaf99', '#cbb4fc', '#b3cde5'];

export function musicApp({ view, T, volume, changed, visible }) {
  const sound = soundtrack();
  function update(s, timeOnly = false) {
    if (!timeOnly) changed(s.intent ? { name: s.name, i: s.index } : null);
    if (!visible()) return;
    const pane = view.querySelector('.ph-mu');
    if (!pane) return;
    const el = sel => pane.querySelector(sel);
    const seek = el('[data-seek]');
    if (!timeOnly) {
      pane.style.setProperty('--accent', palette[s.index]);
      el('.mu-art').style.backgroundPosition = s.index * 20 + '% center';
      el('.mu-name').textContent = s.name;
      const msg = { held: '잠시 멈춤', resume: '재생을 눌러 주세요', failed: '불러오지 못했어요. 다시 재생', loading: '음악을 여는 중', paused: '재생 일시정지', playing: s.owner === 'radio' ? '차량 라디오' : '재생 중', off: tracks[s.index][3] }[s.status];
      el('.mu-state').textContent = t(msg);
      el('.mu-top').classList.toggle('mu-error', s.status === 'failed');
      const play = el('[data-mu=play]');
      const action = t(s.intent ? '일시 정지' : '재생');
      play.setAttribute('aria-label', action);
      play.innerHTML = icon(s.intent ? 'pause' : 'play');
      const repeat = el('[data-mu=repeat]');
      repeat.setAttribute('aria-pressed', String(s.repeat));
      el('[data-mu=stop]').disabled = s.status === 'off';
      for (const b of pane.querySelectorAll('[data-song]')) {
        const current = Number(b.dataset.song) === s.index;
        b.setAttribute('aria-current', String(current));
        if (current) b.setAttribute('aria-label', action + ' ' + s.name);
        else b.removeAttribute('aria-label');
        b.classList.toggle('sounding', current && s.intent);
      }
      seek.disabled = !['playing', 'paused', 'held'].includes(s.status);
    }
    if (!seek.matches(':active')) {
      seek.max = s.duration;
      seek.value = s.at;
      seek.style.setProperty('--fill', (100 * s.at / s.duration).toFixed(2) + '%');
      const pos = timer(s.at), end = timer(Math.round(s.duration));
      if (seek.getAttribute('aria-valuetext') !== pos) seek.setAttribute('aria-valuetext', pos);
      if (el('.mu-time').textContent !== pos) el('.mu-time').textContent = pos;
      if (el('.mu-end').textContent !== end) el('.mu-end').textContent = end;
    }
    const vol = el('#ph-vol');
    if (+vol.value !== s.volume) vol.value = s.volume;
    const value = Math.round(100 * s.volume) + '%';
    if (el('.mu-percent').textContent !== value) {
      vol.setAttribute('aria-valuetext', value);
      vol.style.setProperty('--fill', value);
      el('.mu-percent').textContent = value;
    }
  }
  sound.listen(update);
  update(sound.state());
  return {
    html: (settings = '') => `<div class="ph-mu">
      <section class="mu-main">
        <div class="mu-top">${art(0)}<div><small class="mu-state" role="status"></small><b class="mu-name" lang="en"></b><small class="mu-by">HoliznaCC0</small></div></div>
        <div class="mu-line"><time class="mu-time"></time><input type="range" data-seek min="0" step="0.1" aria-label="${t('재생 위치')}"><time class="mu-end"></time></div>
        <div class="mu-buttons">${control('repeat', '한 곡 반복')}${control('prev', '이전 곡')}${control('play', '재생')}${control('next', '다음 곡')}${control('stop', T.stop)}</div>
        <label class="mu-line">${icon('speaker')}<input id="ph-vol" type="range" min="0" max="1" step="0.01" aria-label="${t(T.vol)}"><span class="mu-percent"></span></label>
      </section><section class="mu-library"><div class="mu-title"><b>${T.stations}</b><small>CC0 1.0</small></div>${playlist()}${settings}</section></div>`,
    bind() {
      const pane = view.querySelector('.ph-mu');
      if (!pane) return;
      pane.onclick = e => {
        const b = e.target.closest('button');
        if (!b || b.disabled) return;
        if (b.hasAttribute('data-song')) {
          const i = +b.dataset.song;
          return i === sound.state().index ? sound.toggle() : sound.select(i);
        }
        const cmd = b.dataset.mu;
        if (cmd === 'play') sound.toggle();
        if (cmd === 'stop') sound.stop();
        if (cmd === 'repeat') sound.repeat();
        if (cmd === 'next' || cmd === 'prev') sound.next(cmd === 'next' ? 1 : -1);
      };
      pane.querySelector('#ph-vol').oninput = e => { sound.level(+e.target.value); volume(+e.target.value); };
      pane.querySelector('[data-seek]').oninput = e => {
        const position = timer(+e.target.value);
        e.target.setAttribute('aria-valuetext', position);
        pane.querySelector('.mu-time').textContent = position;
        e.target.style.setProperty('--fill', (100 * +e.target.value / +e.target.max).toFixed(2) + '%');
        sound.seek(+e.target.value);
      };
      update(sound.state());
    },
  };
}
