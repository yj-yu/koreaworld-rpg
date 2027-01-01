// A draft stays in this page until the visitor copies it or opens the GitHub form.
export const labels = {
  heading: ['우리 동네에서 발견한 것', 'What did you notice in your neighborhood?'],
  lead: ['전국 어디든 길과 건물, 시민의 행동이 실제와 다른 곳을 알려주세요.', 'Help improve streets, buildings and everyday life anywhere in Korea.'],
  topic: ['무엇에 관한 제보인가요?', 'What would you like to report?'],
  road: ['도로와 교통', 'Roads and traffic'],
  place: ['건물과 장소', 'Buildings and places'],
  people: ['시민과 생활', 'Citizens and daily life'],
  where: ['어느 지역인가요?', 'Where in Korea?'],
  what: ['게임에서 어떻게 해 보셨나요?', 'What happened in the game?'],
  expected: ['실제 모습이나 참고 자료 (선택)', 'What you expected or a public source (optional)'],
  preview: ['제보 미리보기', 'Report preview'],
  empty: ['지역과 상황을 적으면 이곳에 제보 내용이 보여요.', 'Enter a location and describe what happened to preview your report.'],
  privacy: ['집 주소와 개인정보는 빼주세요. GitHub에서 직접 제출하면 공개됩니다. 계정이 없어도 내용을 복사할 수 있어요.', 'Leave out private addresses and personal details. Submitting on GitHub makes this public. Copying requires no account.'],
  copy: ['내용 복사', 'Copy text'],
  review: ['GitHub에서 검토 ↗', 'Review on GitHub ↗'],
  copied: ['제보 내용을 복사했어요.', 'Report copied.'],
  manual: ['선택한 내용을 직접 복사해 주세요.', 'Copy the selected text manually.'],
  game: ['게임 열기', 'Play KO-OP'],
  assets: ['3D 모델 기여하기', 'Contribute a 3D model'],
  reports: ['기존 제보 보기', 'Browse issues'],
  area: ['예: 부산역 광장 앞', 'Example: Busan Station plaza'],
  roadHint: ['예: 역에서 항구 방향으로 걸으면 횡단보도 중간에 멈춰요.', 'Example: Walking toward the port, I get stuck halfway across the crosswalk.'],
  placeHint: ['예: 광장에서 역을 보면 출입구가 땅에 묻혀 있어요.', 'Example: From the plaza, the station entrance is buried in the ground.'],
  peopleHint: ['예: 식당에서 창가 자리를 고르면 바닥에 앉아요.', 'Example: Choosing a window seat in a restaurant puts me on the floor.'],
  ends: ['이 기기에서 게임이 끝난 기록 (전송되지 않음)', 'How the game last ended on this device (not sent)'],
  need: ['지역과 상황을 모두 적어 주세요.', 'Enter both a location and a description.'],
};

export function reportDraft(kind, place, seen, change, lang) {
  const title = '[' + labels[kind][lang] + '] ' + place.trim();
  const symptom = [seen.trim(), change.trim() && labels.expected[lang] + '\n' + change.trim()].filter(Boolean).join('\n\n');
  const params = new URLSearchParams({ template: 'bug_report.yml', title, location: place.trim(), symptom });
  return { text: title + '\n\n' + symptom, url: 'https://github.com/yj-yu/koreaworld-rpg/issues/new?' + params };
}

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);
  const form = el('report'), kind = el('kind'), place = el('place'), seen = el('seen'), change = el('change');
  const draft = el('draft'), status = el('status');
  let lang = Number((new URLSearchParams(location.search).get('lang') || navigator.language).startsWith('en'));
  const t = key => labels[key][lang];
  for (const value of ['road', 'place', 'people']) kind.add(new Option('', value));
  const render = () => {
    status.textContent = '';
    seen.placeholder = t(kind.value + 'Hint');
    const d = reportDraft(kind.value, place.value, seen.value, change.value, lang);
    draft.textContent = [place, seen, change].some(e => e.value.trim()) ? d.text : t('empty');
    return d;
  };
  const translate = () => {
    document.documentElement.lang = lang ? 'en' : 'ko';
    document.title = t('heading') + ' | KO-OP';
    el('language').textContent = lang ? '한국어' : 'English';
    for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
    for (const o of kind.options) o.textContent = t(o.value);
    place.placeholder = t('area');
    render();
  };
  // The game notes on the device why a page ended (index.html, koop.ends). Shown here so a player can copy it into a report.
  try {
    const ends = JSON.parse(localStorage.getItem('koop.ends')) || [];
    if (ends.length) {
      el('ends').hidden = false;
      el('ends').querySelector('pre').textContent = ends.slice(-8).reverse().map(e => [e.at + 'Z', e.why, e.sec + ' s', e.play ? 'playing' : 'loading',
        'textures ' + (e.tex ?? '?'), 'geometries ' + (e.geo ?? '?'), ...(e.ch == null ? [] : ['tiles ' + e.ch]), ...(e.scr ? [e.scr] : []), ...(e.lean ? ['lighter ' + e.lean] : []), ...(e.mode ? [e.mode + (e.v ? ' ' + e.v + ' m/s' : '')] : []), ...(e.n ? [e.n] : []), ...(e.kp ? ['north map'] : []), ...(e.prog ? ['shaders ' + e.prog] : []), e.build].join(', ')).join('\n');
    }
  } catch {}
  el('language').onclick = () => { lang = 1 - lang; translate(); };
  form.oninput = render;
  const valid = () => {
    for (const e of [place, seen]) if (!e.value.trim()) {
      e.focus(); status.textContent = t('need'); return false;
    }
    return true;
  };
  el('copy').onclick = async () => {
    if (!valid()) return;
    try { await navigator.clipboard.writeText(render().text); status.textContent = t('copied'); }
    catch { draft.focus(); getSelection().selectAllChildren(draft); status.textContent = t('manual'); }
  };
  form.onsubmit = e => {
    e.preventDefault();
    if (valid()) window.open(render().url, '_blank', 'noopener,noreferrer');
  };
  translate();
}
