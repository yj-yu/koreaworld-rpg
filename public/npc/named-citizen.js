// 내 이름으로 만든 시민은 기기 안에서만 관리한다. 이름, 좌표를 식별자로 쓰지 않는다.
// 일과와 앵커는 기존의 서울 자료를 참조한다. 사용자 위치와 원본 시민의 이름, 인연은 저장하지 않는다.
export const RECORDS = 'seoulworld-rpg.citizens.v1';
export const cleanName = s => typeof s === 'string' ? Array.from(s.replace(/[\u0000-\u001f<>"'&]/g, '').trim()).slice(0, 12).join('') : '';
export const newId = () => 'local:' + Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('');
const valid = row => /^local:[0-9a-f]{32}$/.test(row?.id) && cleanName(row.name);
const source = c => !c.local && c.age >= 20 && c.planW?.length && c.planR?.length && c.anchors?.home;
function rows() {
  try {
    const list = JSON.parse(localStorage.getItem(RECORDS) || '[]');
    if (Array.isArray(list)) return list;
  } catch {}
  return null;
}
function write(row) {
  try {
    const list = rows();
    if (!list) return false;
    const i = list.findIndex(r => r?.id === row.id);
    list[i < 0 ? list.length : i] = row;
    localStorage.setItem(RECORDS, JSON.stringify(list));
    return true;
  } catch { return false; }
}

// 같은 직업, 동네의 생활 패턴을 쓰되 독립적인 하루를 보낸다. 출근, 휴식 시간대를 최대 6분씩 흩는다.
export function materialize(r, base, rest) {
  const name = cleanName(r.name), { age, occupation, district, districtShort, housing_type, family_type, marital_status, province, country } = base;
  const shift = (parseInt(r.id.slice(-4), 16) % 13 - 6) / 60;
  const plan = rows => rows.map(([a, b, ...fields]) => [a ? a + shift : 0, b === 24 ? b : b + shift, ...fields]);
  const planW = plan(base.planW), planR = plan(base.planR);
  const profile = r.profile?.body === 'm' || r.profile?.body === 'f' ? r.profile : null;
  return {
    uuid: r.id, local: true, pattern: base.uuid, displayName: name, age, occupation, district, districtShort,
    sex: profile ? profile.body === 'f' ? '여자' : '남자' : base.sex, profile,
    housing_type, family_type, marital_status, province, country,
    persona: `${name} 씨는 ${districtShort}에 살며 쉬는 날에는 ${base.anchors.leisure.label} 근처에서 시간을 보냅니다.`,
    anchors: structuredClone(base.anchors), planW, planR, plan: rest ? planR : planW, rel: [[base.uuid, 'n', .1]],
  };
}

export function loadNamed(citizens) {
  for (const r of rows() || []) {
    if (!valid(r) || citizens.some(c => c.uuid === r.id)) continue;
    const base = citizens.find(c => c.uuid === r.pattern && source(c));
    if (base) citizens.push(materialize(r, base, false));
  }
}

export function makeNamed(citizens, intent, point, profile, rest) {
  if (!valid(intent)) throw Error('Invalid local citizen');
  const old = citizens.find(c => c.uuid === intent.id && c.local);
  if (old) return { citizen: old, fresh: false, saved: true };
  const distance = ({ anchors: { home: a } }) => (a.lat - point.lat) ** 2 + ((a.lon - point.lon) * .8) ** 2;
  const nearby = citizens.filter(source).sort((a, b) => distance(a) - distance(b)).slice(0, 5);
  const pool = nearby.filter(c => c.sex === (profile?.body === 'f' ? '여자' : '남자'));
  const choices = pool.length ? pool : nearby;
  const base = choices[parseInt(intent.id.slice(-8), 16) % choices.length];
  if (!base) throw Error('Missing citizen routines');
  const record = { id: intent.id, name: cleanName(intent.name), pattern: base.uuid, profile };
  const citizen = materialize(record, base, rest);
  citizens.push(citizen);
  return { citizen, fresh: true, saved: write(record) };
}

export function saveNamedLook(n, profile) {
  n.profile = structuredClone(profile);
  n.sex = profile.body === 'f' ? '여자' : '남자';
  return write({ id: n.uuid, name: n.displayName, pattern: n.pattern, profile: n.profile });
}

// 명시적인 시작 선택, 빙의 또는 해제 뒤에는 지연된 이어하기가 끼어들지 않는다.
export function canResume(win, chosen) {
  return !chosen && !win.__namedSpawn && !(win.__bootSpawn && !win.__spawnPick);
}
