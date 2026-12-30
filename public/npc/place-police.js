// Who answers in a place, what they say and what they wear (room-help.js brings them in). Real agencies, checked 2026-12:
//   Seoul's own subway lines    지하철경찰대 of the Seoul police: ordinary officers in the ordinary uniform. 지하철보안관 of the operator may only
//                               hold somebody back until they come: they have no police powers
//   Korail, KTX, SRT, 공항철도    철도경찰 (철도특별사법경찰대, Ministry of Land): ivory shirt with navy trim, navy trousers, navy mesh vest, as in
//                               its dress code (철도특별사법경찰관 복제 및 기장수여 등에 관한 규정, 별표 1, 2025. 7. 31.). Its marks are left out
//   airports                    공항경찰단 (Incheon), 공항경찰대 (Gimpo, Gimhae, Jeju): ordinary officers. 특수경비원 of the airport hold on until then.
//                               Elsewhere the nearest ordinary police drive over
//   department stores, halls, emergency rooms    보안요원, then the ordinary police. An emergency centre has to keep security staff day and night
// ESTIMATES: how many guards there are, how soon they come, which subway stations have a 보안관 on duty at that moment, how the guards dress.
// They stay with the player only inside the place. Outside, the ordinary police take over (traffic-ext/pursuit.js).
// No THREE and no DOM: tests/place-police.mjs runs it.
import { officerWear } from './citizen-double.js';

const bare = n => { const s = String(n || '').replace(/\(.*\)$/, '').trim(); return s === '서울역' ? s : s.replace(/역$/, ''); };
// Line 1 is run by the city only between Seoul Station and Cheongnyangni. Lines 3 and 4 go on as Korail's beyond the city limits.
const CITY_1 = new Set(['서울역', '시청역', '종각역', '종로3가역', '종로5가역', '동대문역', '동묘앞역', '신설동역', '제기동역', '청량리역'].map(bare));
const KORAIL_34 = new Set(['삼송역', '원흥역', '원당역', '화정역', '대곡역', '백석역', '마두역', '정발산역', '주엽역', '대화역',
  '선바위역', '경마공원역', '대공원역', '과천역', '정부과천청사역', '인덕원역', '평촌역', '범계역', '금정역', '산본역', '수리산역', '대야미역', '반월역', '상록수역', '한대앞역', '중앙역', '고잔역', '초지역', '안산역', '신길온천역', '능길역', '정왕역', '오이도역'].map(bare));
const KORAIL = new Set(['경의중앙', '수인분당', '경춘', '경강', '서해', '공항']);
/** the railway police answer on this line and at this station */
export const byRail = (line, station) => KORAIL.has(line) || line === '1' && !CITY_1.has(bare(station)) || (line === '3' || line === '4') && KORAIL_34.has(bare(station));

const suit = (outfit, ages = [24, 46]) => (look, id) => {
  const h = look.hashOf(id), f = h & 256, age = ages[0] + h % (ages[1] - ages[0]), p = look.archAvatar({ uuid: id, age }, f ? 'kr-office-f' : 'kr-office-m', { ht: (h >>> 10) % 3 - 1 });
  delete p.trim; delete p.outer; p.acc = {}; if (!f) p.hair = 'm-crop'; return { profile: p, opts: { id, age, gear: { outfit } } };
};
const BOOTS = 'ankle-boots #17181b', BELT = 'duty-belt #17181b', RADIO = 'radio #17181b';
export const WEAR = {
  officer: officerWear,
  rail: suit({ wear: ['slacks #1a2338', 'police-shirt #e6dfca', 'vest-tactical #3b5596'], shoes: BOOTS, props: ['duty-cap #1a2338', BELT, RADIO, 'police-mark #dfe5e8'] }),
  marshal: suit({ wear: ['cargo #1d2129', 'police-shirt #2c3a55', 'vest-tactical #17191d'], shoes: BOOTS, props: ['cap #17191d', BELT, RADIO, 'name-tag #e8e8e4'] }),
  airport: suit({ wear: ['slacks #1b202b', 'police-shirt #24344f', 'vest-tactical #1b1e24'], shoes: BOOTS, props: ['cap #1b202b', BELT, RADIO, 'name-tag #e8e8e4'] }),
  store: suit({ wear: ['slacks #17181b', 'shirt-tie #f3f1ec', 'blazer #17181b'], shoes: 'derby #141416', props: [RADIO, 'name-tag #d9c07a'] }),
  hospital: suit({ wear: ['slacks #20242c', 'police-shirt #8fa3b5', 'vest-tactical #20242b'], shoes: BOOTS, props: [BELT, RADIO, 'name-tag #e8e8e4'] }),
};

// Korean first, English in public/i18n/en.json
// name: for logs and tests. stop: the first order. over: to somebody the guards already hold
const unit = (key, name, wear, stop, over) => ({ key, name, wear, stop, over });
export const UNITS = {
  street: unit('street', '경찰', 'officer', '경찰입니다! 멈추세요! 움직이지 마세요!', '경찰입니다. 이제 저희가 맡겠습니다.'),
  metro: unit('metro', '지하철경찰대', 'officer', '지하철경찰대입니다! 멈추세요! 움직이지 마세요!', '지하철경찰대입니다. 이제 저희가 맡겠습니다.'),
  rail: unit('rail', '철도경찰', 'rail', '철도경찰입니다! 멈추세요! 움직이지 마세요!', '철도경찰입니다. 이제 저희가 맡겠습니다.'),
  incheon: unit('incheon', '공항경찰단', 'officer', '공항경찰단입니다! 멈추세요! 움직이지 마세요!', '공항경찰단입니다. 이제 저희가 맡겠습니다.'),
  airport: unit('airport', '공항경찰대', 'officer', '공항경찰대입니다! 멈추세요! 움직이지 마세요!', '공항경찰대입니다. 이제 저희가 맡겠습니다.'),
};
// after: seconds from the report until they are there. n: how many
const guard = (key, wear, after, stop, n = 2) => ({ key, wear, after, n, stop, hold: '경찰이 올 때까지 여기 계세요.' });
export const GUARDS = {
  marshal: guard('marshal', 'marshal', 12, '지하철보안관입니다. 그만하세요! 경찰을 불렀습니다.'),
  airport: guard('airport', 'airport', 8, '공항 보안요원입니다. 그만하세요! 경찰을 불렀습니다.'),
  store: guard('store', 'store', 9, '보안요원입니다. 그만하세요! 경찰을 불렀습니다.'),
  hospital: guard('hospital', 'hospital', 5, '병원 보안요원입니다. 그만하세요! 경찰을 불렀습니다.'),
};
export const NEXT = { metro: '신고가 접수되었습니다. 다음 역에서 지하철경찰대가 탑니다', rail: '신고가 접수되었습니다. 다음 역에서 철도경찰이 탑니다' };
export const HANDOVER = '밖으로 나왔습니다. 이제 일반 경찰이 쫓습니다';
export const TAKEN = { street: '경찰관이 밖으로 데려갑니다', metro: '지하철경찰대가 밖으로 데려갑니다', rail: '철도경찰이 밖으로 데려갑니다', incheon: '공항경찰단이 밖으로 데려갑니다', airport: '공항경찰대가 밖으로 데려갑니다' };
export const LINES = [...Object.values(UNITS).flatMap(u => [u.stop, u.over]), ...Object.values(GUARDS).flatMap(g => [g.stop, g.hold]), ...Object.values(NEXT), ...Object.values(TAKEN), HANDOVER];

const SHARE = .4; // of the city's stations with a 보안관 there at any moment: about 270 of them work in shifts at some 280 stations, on trains too
const POSTS = { GMP: 'airport', PUS: 'airport', CJU: 'airport', ICN: 'incheon' };
const lot = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return (h >>> 7) % 1000 / 1000; };
/** where: what a place says about itself in indoor(), { type: 'metro' | 'rail' | 'airport' | 'store' | 'hospital', line, station, code, moving }.
 *  -> { unit, guard }. guard: null where nobody but the police answers */
export function answers(where) {
  const w = where || {}, t = w.type;
  if (t === 'rail' || t === 'metro' && byRail(w.line, w.station)) return { unit: UNITS.rail, guard: null };
  if (t === 'metro') return { unit: UNITS.metro, guard: !w.moving && /^[1-9]$/.test(w.line) && lot(w.station) < SHARE ? GUARDS.marshal : null };
  if (t === 'airport') return { unit: UNITS[POSTS[w.code]] || UNITS.street, guard: GUARDS.airport };
  return { unit: UNITS.street, guard: t === 'store' ? GUARDS.store : t === 'hospital' ? GUARDS.hospital : null };
}
