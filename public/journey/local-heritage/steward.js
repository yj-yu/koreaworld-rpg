import { element, button, select, openDirectory, tr } from '../directory-controls.js';
import { createCase, siteById, sites, seasons, repairKinds, inspectIssue, addRepair, scorePlan } from './steward-model.js';
import { buildAccessibleRoute, scheduleSeason, travelModes } from './steward-route.js';
import { readSave, writeSave } from './steward-save.js';
import { buildReport, reportChecklist, serializeReport } from './steward-report.js';
import { createCampaign, campaignSummary, siteNames } from './steward-campaign.js';
import { resolveEvent } from './steward-events.js';
import { writeCampaign } from './steward-campaign-save.js';

function siteLabel(site) { return site.name + ' / ' + site.district; }

export function openStewardship(province = '') {
  const view = openDirectory('local-heritage-stewardship', '향토유산 보존 현장 시즌', '보존 현장 준비 중');
  if (!view) return;
  const { dialog } = view;
  element('small', dialog, tr('등록 자료를 바탕으로 한 가상 보존 시뮬레이션입니다. 실제 보수 지시가 아닙니다.'));
  const controls = element('div', dialog, null, 'md-filters');
  const available = sites.filter(site => !province || site.province === province);
  const siteSelect = select(controls, available.map(site => [site.id, siteLabel(site)]));
  siteSelect.multiple = true;
  siteSelect.size = Math.min(5, available.length);
  siteSelect.setAttribute('aria-label', tr('보존 현장 선택'));
  const seasonSelect = select(controls, seasons.map(season => [season, season]));
  seasonSelect.setAttribute('aria-label', tr('계절 선택'));
  const modeSelect = select(controls, travelModes.map(mode => [mode, mode]));
  modeSelect.setAttribute('aria-label', tr('접근성 모드'));
  const actions = element('div', dialog, null, 'md-actions');
  button(actions, tr('현장 점검 시작'), () => start());
  button(actions, tr('현재 현장 다시 시작'), () => start(true));
  const routeOutput = element('section', dialog);
  const campaignOutput = element('section', dialog);
  const output = element('section', dialog);
  let state = null;
  let save = readSave();

  function selectedIds() {
    return [...siteSelect.selectedOptions].map(option => option.value);
  }
  function saveCurrent() {
    const key = state.siteId + ':' + state.season;
    save = { ...save, v: 2, cases: { ...save.cases, [key]: { ...state, updatedAt: Date.now() } }, selected: key };
    writeSave(save);
  }
  function renderRoute() {
    const ids = selectedIds();
    const route = buildAccessibleRoute(ids, ids[0], modeSelect.value);
    const schedule = scheduleSeason(ids, seasonSelect.value, modeSelect.value);
    routeOutput.replaceChildren();
    element('h3', routeOutput, tr('순회 경로'));
    element('p', routeOutput, tr('순회 거리') + ': ' + route.distance + ' km / ' + tr('예상 일수') + ': ' + schedule.days);
    element('p', routeOutput, route.accessible ? tr('경로가 준비되었습니다') : tr('접근 불가 현장') + ': ' + route.blocked.join(', '));
    element('small', routeOutput, route.stops.map(id => siteById(id).name).join(' → '));
  }
  const routeButton = button(actions, tr('순회 경로 계산'), renderRoute);
  routeButton.className = 'md-wide';
  let activeCampaign = null;
  function renderCampaign(campaign) {
    activeCampaign = campaign;
    const summary = campaignSummary(campaign);
    campaignOutput.replaceChildren();
    element('h3', campaignOutput, tr('계절 캠페인 요약'));
    element('p', campaignOutput, tr('보존 현장 선택') + ': ' + summary.sites + ' / ' + tr('예상 일수') + ': ' + summary.days);
    element('p', campaignOutput, tr('순회 거리') + ': ' + summary.distance + ' km / ' + tr('계획 점수') + ': ' + summary.score);
    element('p', campaignOutput, tr('배치 인력') + ': ' + summary.people + ' / ' + tr('인력 비용') + ': ' + summary.resourceCost);
    element('p', campaignOutput, tr('미해결 계절 사건') + ': ' + summary.events + ' / ' + tr('추가 일정') + ': ' + summary.eventDays);
    element('p', campaignOutput, tr('연결되지 않은 증거') + ': ' + (summary.evidenceMissing || 0));
    element('small', campaignOutput, siteNames(campaign).join(' → '));
    for (const event of campaign.events || []) {
      const card = element('article', campaignOutput);
      element('strong', card, event.kind + ' / ' + (event.resolved ? tr('해결') : tr('미해결')));
      element('small', card, tr(event.clue));
      if (!event.resolved) {
        const prepare = button(card, tr('사건 준비'), () => renderCampaign({
          ...campaign,
          events: campaign.events.map(item => item.id === event.id ? resolveEvent(item, 'prepare') : item)
        }));
        const defer = button(card, tr('사건 지연'), () => renderCampaign({
          ...campaign,
          events: campaign.events.map(item => item.id === event.id ? resolveEvent(item, 'defer') : item)
        }));
        prepare.className = 'md-switch';
        defer.className = 'md-switch';
      }
    }
    const saveCampaignButton = button(campaignOutput, tr('캠페인 계획 저장'), () => {
      const saved = writeCampaign(activeCampaign);
      element('small', campaignOutput, saved ? tr('캠페인 계획을 저장했습니다.') : tr('캠페인 계획을 저장하지 못했습니다.'));
    });
    saveCampaignButton.className = 'md-wide';
  }
  const campaignButton = button(actions, tr('계절 캠페인 요약'), () => {
    renderCampaign(createCampaign(selectedIds(), seasonSelect.value, modeSelect.value));
  });
  campaignButton.className = 'md-wide';

  function start(force = false) {
    const id = selectedIds()[0] || available[0]?.id;
    if (!id) return;
    const key = id + ':' + seasonSelect.value;
    state = !force && save.cases[key] ? save.cases[key] : createCase(id, seasonSelect.value);
    renderRoute();
    render();
  }
  function render() {
    output.replaceChildren();
    if (!state) {
      element('p', output, tr('현장을 선택하고 점검을 시작하세요.'));
      return;
    }
    const site = siteById(state.siteId);
    element('h3', output, siteLabel(site) + ' / ' + state.season);
    element('p', output, tr('가상 예산') + ': ' + state.budget + ' / ' + tr('사용') + ': ' + state.spent);
    const list = element('div', output, null, 'md-grid');
    for (const issue of state.issues) {
      const card = element('article', list);
      element('strong', card, tr(issue.kind));
      element('small', card, tr(issue.evidence) + ' / ' + tr('심각도') + ' ' + issue.severity);
      const inspectButton = button(card, tr(issue.discovered ? '점검 완료' : '증거 확인'), () => {
        state = inspectIssue(state, issue.id);
        saveCurrent();
        render();
      });
      inspectButton.disabled = issue.discovered;
      if (issue.discovered) element('small', card, tr('보수 순서를 계획에 반영하세요.'));
    }
    const repair = select(output, [['', tr('보수 단계 선택')], ...repairKinds.map(item => [item, tr(item)])]);
    repair.setAttribute('aria-label', tr('보수 단계 선택'));
    const add = button(output, tr('단계 추가'), () => {
      if (!repair.value) return;
      state = addRepair(state, repair.value);
      repair.value = '';
      saveCurrent();
      render();
    });
    add.disabled = !repair.value;
    repair.onchange = () => { add.disabled = !repair.value; };
    const result = scorePlan(state);
    element('p', output, tr('계획 점수') + ': ' + result.score + ' / 100');
    const reportButton = button(output, tr('보고서 미리 보기'), () => {
      const route = buildAccessibleRoute(selectedIds(), selectedIds()[0], modeSelect.value);
      const report = buildReport({ ...state, ...result, updatedAt: Date.now() }, route);
      const preview = element('pre', output);
      preview.className = 'md-report';
      preview.textContent = serializeReport(report);
      for (const item of reportChecklist(report)) {
        const line = element('small', output, tr(item.label) + ': ' + item.value);
        line.dataset.complete = item.done ? 'true' : 'false';
      }
    });
    reportButton.className = 'md-wide';
    if (result.reasons.length) element('small', output, result.reasons.join(' / '));
    const finish = button(output, tr('현장 보고서 저장'), () => {
      state = { ...state, ...result, completed: result.complete };
      saveCurrent();
      render();
    });
    finish.disabled = !result.complete;
    if (state.completed) element('strong', output, tr('이번 계절의 보존 보고서를 저장했습니다.'));
  }
  renderRoute();
  start();
}
