export const styles = `
.ts-people {
  color: #edf4fd;
  font: 400 15px/1.55 system-ui, sans-serif;
  text-align: left;
  overflow-wrap: anywhere;
  word-break: keep-all;
  container-type: inline-size;
  --text: #edf4fd;
  --sub: #b8c9dc;
  --mint: #88edce;
  --gold: #ffdb96;
  --line: #40556e;
}
.ts-people * { box-sizing: border-box; }
.ts-people p, .ts-people h3, .ts-people h4, .ts-people blockquote, .ts-people ol { margin: 0; }
.ts-people h3 { font-size: 1.06em; color: var(--text); }
.ts-people h4 { font-size: 1em; }
.ts-people small { font-size: .86em; font-weight: 450; }
.ts-people button {
  font: inherit;
  color: var(--text);
  background: #20354d;
  border: 1px solid #49637c;
  border-radius: 10px;
  min-height: 43px;
  padding: .46em .65em;
  font-weight: 600;
  cursor: pointer;
  touch-action: manipulation;
  white-space: normal;
}
.ts-people button:disabled { opacity: .55; cursor: default; }
.ts-people button:enabled:hover { border-color: var(--gold); }
.ts-people :is(button, summary, input):focus-visible {
  outline: 3px solid #fff;
  outline-offset: 2px;
}
.ts-people :is(h3, blockquote, button) { scroll-margin: 72px 0 20px; }
.ts-people button[aria-pressed="true"] {
  background: #173e46;
  color: var(--mint);
  border-color: var(--mint);
  box-shadow: inset 0 0 0 1px var(--mint);
}
.ts-people .ts-people-top, .ts-people .ts-people-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 6px 12px;
}
.ts-people .ts-people-clock, .ts-people .ts-people-arrival,
.ts-people .ts-people-cost, .ts-people .ts-people-timestamp {
  font-variant-numeric: tabular-nums;
  color: var(--mint);
  font-weight: 650;
}
.ts-people .ts-people-top { font-size: 1.1em; }
.ts-people .ts-people-muted, .ts-people .ts-people-fiction,
.ts-people .ts-people-cost, .ts-people .ts-people-place {
  font-size: .92em;
  color: var(--sub);
  font-weight: 400;
}
.ts-people .ts-people-fiction { margin: 3px 0 11px; }
.ts-people .ts-people-warning { color: var(--gold); }
.ts-people .ts-people-panorama {
  border-radius: 13px;
  border: 1px solid var(--line);
  overflow: hidden;
}
.ts-people .ts-people-panorama svg { display: block; width: 100%; height: auto; }
.ts-people .ts-people-scene { color: #f3e4cf; margin-top: 8px; }
.ts-people .ts-people-people, .ts-people .ts-people-jumps, .ts-people .ts-people-paces {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  margin-block: 11px;
}
.ts-people .ts-people-person {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  text-align: left;
  gap: 9px;
}
.ts-people .ts-people-person b {
  flex: none;
  width: 1.7em;
  text-align: center;
  border-radius: 50%;
  line-height: 1.7em;
  color: #11243c;
  background: #c5d5e9;
}
.ts-people .ts-people-person[aria-pressed="true"] b { background: var(--mint); }
.ts-people .ts-people-person small, .ts-people .ts-people-decision small,
.ts-people .ts-people-outcome small { display: block; color: var(--sub); }
.ts-people .ts-people-talk {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 16px;
  margin: 14px 0;
}
.ts-people .ts-people-talk > * { min-width: 0; }
.ts-people .ts-people-observation { margin: 5px 0; }
.ts-people .ts-people-question { color: var(--gold); margin: 7px 0; }
.ts-people blockquote {
  border-left: 3px solid var(--mint);
  color: var(--mint);
  background: #89edce0d;
  padding: 7px 12px;
  margin-top: 6px;
}
.ts-people .ts-people-ask { color: var(--gold); text-align: left; margin-top: 6px; }
.ts-people .ts-people-info {
  padding: 12px 14px;
  background: #162941;
  border-radius: 10px;
  align-self: start;
}
.ts-people .ts-people-info p { margin-top: 4px; }
.ts-people .ts-people-route { font-size: .94em; }
.ts-people .ts-people-stops {
  margin-top: 6px;
  padding: 0 0 0 20px;
  list-style: circle;
  color: var(--sub);
}
.ts-people .ts-people-stops li::marker { color: var(--mint); }
.ts-people .ts-people-actions, .ts-people .ts-people-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 10px;
}
.ts-people .ts-people-decision, .ts-people .ts-people-compare, .ts-people .ts-people-timeline,
.ts-people .ts-people-experiment, .ts-people .ts-people-back {
  padding-top: 13px;
  margin-top: 14px;
  border-top: 1px solid var(--line);
}
.ts-people .ts-people-actions :is(.ts-people-now, .ts-people-hold) {
  border-color: var(--mint);
  background: #173e46;
  color: var(--mint);
}
.ts-people .ts-people-finish { background: var(--mint); color: #10233a; }
.ts-people .ts-people-headings, .ts-people .ts-people-traveler {
  display: grid;
  width: 100%;
  grid-template-columns: 1.25fr 1fr 1fr;
  align-items: center;
  font-size: .95em;
  font-variant-numeric: tabular-nums;
  text-align: center;
  gap: 6px;
  padding-inline: 8px;
}
.ts-people .ts-people-traveler { margin-top: 5px; }
.ts-people .ts-people-headings { color: var(--sub); margin-top: 7px; }
.ts-people .ts-people-headings span:first-child, .ts-people .ts-people-traveler span:first-child { text-align: left; }
.ts-people .ts-people-outcome, .ts-people .ts-people-slice {
  border-radius: 10px;
  border: 1px solid var(--line);
  padding: 12px;
  background: #17293e;
}
.ts-people .ts-people-outcome.chosen { border-color: #87ebcbb0; }
.ts-people .ts-people-outcome h4, .ts-people .ts-people-slice h4,
.ts-people .ts-people-ledger h4 { color: var(--gold); margin-bottom: 8px; }
.ts-people .ts-people-milestones {
  color: var(--sub);
  font-size: .9em;
  font-variant-numeric: tabular-nums;
  padding-block: 6px;
  margin-bottom: 8px;
  border-block: 1px solid var(--line);
}
.ts-people .ts-people-milestones p { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1px 6px; }
.ts-people .ts-people-arrival { font-size: 1.24em; }
.ts-people .ts-people-encounter { font-size: .92em; margin: 8px 0; color: #cedcee; }
.ts-people .ts-people-cause {
  display: grid;
  gap: 3px;
  margin-top: 10px;
  padding-left: 12px;
  border-left: 2px solid var(--mint);
}
.ts-people .ts-people-cause span { color: var(--sub); }
.ts-people .ts-people-scrub {
  display: block;
  width: 100%;
  height: 36px;
  margin: 0;
  accent-color: var(--mint);
  cursor: pointer;
}
.ts-people .ts-people-jumps { margin-top: 0; }
.ts-people .ts-people-slice small { display: block; color: var(--sub); }
.ts-people .ts-people-slice progress { display: block; width: 100%; height: 9px; accent-color: var(--mint); margin-top: 6px; }
.ts-people .ts-people-details summary { color: var(--gold); cursor: pointer; padding: 12px 0; }
.ts-people .ts-people-details p + p { margin-top: 8px; }
.ts-people .ts-people-leg {
  text-align: left;
  width: 100%;
  display: grid;
  grid-template-columns: 1fr auto;
  column-gap: 8px;
  border-radius: 6px;
  margin-bottom: 5px;
  font-size: .92em;
  background: #16273a;
}
.ts-people .ts-people-leg[aria-current="time"] { background: #18434a; border-color: var(--mint); }
.ts-people .ts-people-timestamp { order: 0; }
.ts-people .ts-people-event { order: 2; }
.ts-people .ts-people-place { order: 3; }
.ts-people .ts-people-cost { order: 1; }
.ts-people .ts-people-leg > * { min-width: 0; }
.ts-people .ts-people-back { margin-top: 0; }
.ts-people .ts-people-diary-open { color: var(--mint); }
.ts-people .ts-people-synchronized {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
  margin-top: 14px;
}
.ts-people .ts-people-player { min-width: 0; }
.ts-people .ts-people-player svg {
  display: block;
  width: 100%;
  border-radius: 10px;
  margin: 8px 0;
  background: #0c1b2f;
}
.ts-people .ts-people-legend { display: flex; gap: 4px 12px; font-size: .9em; flex-wrap: wrap; }
.ts-people .ts-people-who { color: var(--gold); margin-top: 10px; }
.ts-people .ts-people-moment {
  background: #192d43;
  padding: 9px;
  font-size: .93em;
  border-radius: 7px;
  border-left: 4px solid;
}
.ts-people .ts-people-moment.match { background: #1b4846; }
.ts-people .ts-people-moments .ts-people-muted { margin-top: 10px; }
.ts-people .ts-people-diary-pin { background: var(--mint); color: #11263a; }
.ts-people .ts-people-diary-msg { color: var(--mint); margin-top: 8px; font-size: .93em; }
.ts-people .ts-people-diary-notes { display: grid; gap: 5px; margin: 12px 0; }
.ts-people .ts-people-diary-note { text-align: left; font-size: .93em; }
.ts-people .ts-people-diary-note[hidden] { display: none; }
@container (max-width: 645px) {
  .ts-people .ts-people-synchronized { grid-template-columns: minmax(0, 1fr); }
}
@container (max-width: 555px) {
  .ts-people .ts-people-talk { grid-template-columns: minmax(0, 1fr); gap: 10px; }
  .ts-people .ts-people-person { flex-direction: column; align-items: center; gap: 4px; text-align: center; }
  .ts-people .ts-people-leg { grid-template-columns: 1fr; }
  .ts-people .ts-people-person, .ts-people .ts-people-jumps button, .ts-people .ts-people-pace { padding-inline: .25em; font-size: .92em; }
  .ts-people .ts-people-outcome, .ts-people .ts-people-slice { padding: 9px; font-size: .94em; }
  .ts-people .ts-people-arrival { font-size: 1.08em; }
  .ts-people .ts-people-pair, .ts-people .ts-people-actions { gap: 6px; }
  .ts-people .ts-people-people { gap: 4px; }
  .ts-people .ts-people-traveler, .ts-people .ts-people-headings { font-size: .9em; padding-inline: .35em; }
}
`;
