import { element, button, select, openDirectory, tr } from '../directory-controls.js';
import { audiences, formats, topics, sites, createInterpretation, setAudience, recordConsent, writePanel, reorderPanels, recordFeedback, scoreInterpretation } from './interpretation-model.js';
import { readInterpretation, writeInterpretation } from './interpretation-save.js';
import { createInterpretationArchive } from './interpretation-archive.js';

export function openInterpretation(province = '') {
  const view = openDirectory('local-heritage-interpretation', '향토유산 해설 기록관', '해설 준비 중');
  if (!view) return;
  const { dialog } = view;
  element('small', dialog, '등록 자료를 바탕으로 한 가상 시민기록 시뮬레이션입니다.');
  const available = sites.filter(item => !province || item.district.startsWith(province)).slice(0, 5);
  const siteSelect = select(dialog, available.map(item => [item.id, item.name]));
  siteSelect.multiple = true; siteSelect.size = 3;
  const topic = select(dialog, topics.map(item => [item, item]));
  const audience = select(dialog, audiences.map(item => [item, tr(item)]));
  const format = select(dialog, formats.map(item => [item, tr(item)]));
  const output = element('section', dialog);
  let state = readInterpretation() || createInterpretation(available.slice(0, 3).map(item => item.id));
  function render() {
    output.replaceChildren();
    const result = scoreInterpretation(state);
    element('p', output, tr('점수') + ': ' + result.score + ' / 100');
    for (const id of [...state.panels].sort((a, b) => a.order - b.order).map(panel => panel.siteId)) {
      const item = sites.find(site => site.id === id);
      const card = element('article', output);
      element('strong', card, item.name);
      button(card, tr(state.consent[id]?.accepted ? '완료' : '동의'), () => {
        state = recordConsent(state, id, !state.consent[id]?.accepted); render();
      });
      const panel = state.panels.find(value => value.siteId === id) || {};
      const title = element('input', card); title.value = panel.title || ''; title.placeholder = tr('주제');
      const body = element('textarea', card); body.value = panel.body || ''; body.placeholder = tr('자료');
      const source = select(card, [['등록 자료', tr('자료')], ['현장 관찰', tr('확인')], ['가상 인터뷰', tr('주민')]]);
      source.value = panel.source || '등록 자료';
      button(card, tr('저장'), () => {
        state = writePanel(state, id, { title: title.value, body: body.value, source: source.value }); render();
      });
      button(card, tr('검토'), () => {
        state = recordFeedback(state, id, '접근성 검토', true); render();
      });
    }
    const finish = button(output, tr('제출'), () => {
      const archive = createInterpretationArchive(state, result);
      state = archive ? { ...state, final: true, archive } : { ...state, final: false };
      writeInterpretation(state); render();
    });
    finish.disabled = !result.complete;
    if (result.reasons.length) element('small', output, result.reasons.join(' / '));
    if (state.final) element('strong', output, tr('완료'));
  }
  const controls = element('div', dialog, null, 'md-filters');
  const start = button(controls, tr('선택'), () => {
    const ids = [...siteSelect.selectedOptions].map(option => option.value);
    state = createInterpretation(ids.length === 3 ? ids : available.slice(0, 3).map(item => item.id), topic.value);
    state = setAudience(state, audience.value, format.value); render();
  });
  start.className = 'md-wide';
  render();
}
