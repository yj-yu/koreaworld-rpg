export const style = `
.ts-platform {color:#e5edf4;font-size:14px;line-height:1.55}
.ts-platform p {margin:5px 0}
.ts-platform h3 {font-size:16px;color:#fff;margin:0 0 6px}
.ts-platform .ts-p-layout {display:grid;grid-template-columns:minmax(0,1.28fr) minmax(0,1fr);gap:12px}
.ts-platform .ts-p-block {background:#17283c;border:1px solid #354c62;border-radius:12px;padding:12px;margin:8px 0;min-width:0}
.ts-platform .ts-p-map {width:100%;display:block;max-height:385px;touch-action:manipulation}
.ts-platform .ts-p-row {display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0}
.ts-platform .ts-p-person {width:100%;display:flex;align-items:center;gap:8px;justify-content:space-between;margin:6px 0;text-align:start}
.ts-platform .ts-p-person b {flex-shrink:0;font-variant-numeric:tabular-nums}
.ts-platform .ts-p-pass {color:#88edd3}
.ts-platform .ts-p-warn {color:#ffd292}
.ts-platform .ts-p-muted {color:#b2c8da;font-size:13px}
.ts-platform .ts-p-metric {display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:15px;font-weight:750}
.ts-platform .ts-p-metric strong {color:#85e7d3}
.ts-platform .ts-p-action {font:inherit;font-weight:700;min-height:40px;border-radius:8px;background:#243e53;color:inherit;border:1px solid #596e80;padding:7px 10px;max-width:100%;white-space:normal;cursor:pointer}
.ts-platform .ts-p-action[aria-pressed=true] {border-color:#84dfcc;background:#294f55;box-shadow:inset 0 0 0 1px #84dfcc}
.ts-platform .ts-p-action:disabled {color:#aabbca;background:#1a2c3f;border-color:#435163;cursor:default}
.ts-platform .ts-p-next {background:#93eedb;color:#122331}
.ts-platform .ts-p-row button {flex:1 1 auto;min-width:40px}
.ts-platform details {margin:8px 0}
.ts-platform summary {cursor:pointer;color:#a5ebdc;padding:6px 0}
.ts-platform ol {padding-inline-start:28px;margin:4px 0}
@media(max-width:730px) {
  .ts-platform .ts-p-layout {grid-template-columns:minmax(0,1fr);gap:0}
  .ts-platform .ts-p-block {padding:9px}
  .ts-platform .ts-p-action {font-size:13px;padding:7px;min-height:43px}
}
`;
