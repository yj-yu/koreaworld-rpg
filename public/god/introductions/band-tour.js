import { invite, invitation } from '../../journey/busk-guests.js';
import { players, roster } from './band-walk.js';
import { arrangeSong } from './band-score.js';
import { voice } from './band-audio.js';
import { platforms, ensemble } from './band-platform.js';

export function touringBand(state) {
  const parts = roster(state).filter(i => i !== 0);
  function mount({ at, song }, game, clear) {
    if (!game.THREE || !game.scene) return null;
    const spots = platforms(at, parts, clear, (x, z) => game.heightAt?.(x, z) ?? 0);
    if (!spots.length) return null;
    const group = ensemble(game.THREE, game.scene, spots);
    const mask = spots.reduce((n, spot) => n | (1 << spot.part), 0);
    const score = arrangeSong(song, { mask });
    // The resident musician already plays the bass line. Answer it with
    // short octave pickups, leaving both existing voices intact.
    const events = score.events.map(e => e.part === 3 ?
      { ...e, pitch: e.pitch + 12, length: .35, beat: e.beat + 1.5 } : e);
    let send, parent;
    function schedule(ctx, output, start, end, origin) {
      if (parent !== output) {
        send?.disconnect();
        send = ctx.createGain();
        send.gain.value = .52;
        send.connect(output);
        parent = output;
      }
      for (const event of events) {
        if (event.beat < start || event.beat >= end) continue;
        const when = origin + event.beat * score.seconds;
        if (when < ctx.currentTime - .01) continue;
        voice(ctx, send, score.seconds, event, Math.max(ctx.currentTime, when));
      }
    }
    return {
      count: spots.length,
      pose: group.pose,
      schedule,
      dispose() {
        group.dispose();
        send?.disconnect();
      },
    };
  }
  mount.parts = parts;
  return mount;
}

export function tourPanel(root, { add, button, tr, guide }, state) {
  if (!state && !invitation) return;
  const card = add(root, 'article');
  add(card, 'strong', tr('지방 도시 원정 공연', 'Regional guest tour'));
  const status = add(card, 'p');
  status.setAttribute('role', 'status');
  const factory = state && touringBand(state);
  const toggle = button(card, 'bandTour', '', () => {
    invite(matches() ? null : factory);
    paint();
  });
  function matches() {
    return invitation && (!factory || String(factory.parts) === String(invitation.parts));
  }
  function paint() {
    status.textContent = invitation ? invitation.parts.map(i => tr(...players[i].name)).join(', ') :
      tr('초대된 멤버 없음', 'No guests invited');
    toggle.textContent = matches() ? tr('원정 취소', 'Cancel tour') :
      invitation ? tr('이 멤버로 교체', 'Switch to this group') : tr('거리 공연에 초대', 'Join street shows');
    toggle.hidden = !state && !invitation;
  }
  add(card, 'small', tr('게임 시각 18~22시, 비나 눈이 오지 않을 때 지방 도시의 명소나 번화가에서 버스커를 찾아 걸어서 15m 안으로 다가가세요.',
    'In dry weather from 18:00 to 22:00 game time, walk within 15 m of a busker at a regional landmark or shopping street.'));
  add(card, 'small', tr('기타는 현지 버스커가 맡고 빈자리에 동료가 섭니다. 메뉴에서 도시 거리 소리를 켜면 들려요. 새로 고침 전까지 유지됩니다.',
    'The local busker leads on guitar. Guests join where space allows. Enable city street sounds to listen. Resets on reload.'));
  if (guide) button(card, 'bandShowMap', tr('공연 장소 찾기', 'Find venues'), guide);
  paint();
}
