import { casePasses, summarize, SCORE_KEYS, BLIND_MIN_ACCURACY } from './verdict';
import type { CaseResult } from './verdict';

export interface ReportInput {
  runAt: string;
  imageModel: string;
  judgeModel: string;
  /** Each test room and its before photo, relative to the report. */
  rooms: { name: string; file: string }[];
  styleNames: Record<string, string>;
  results: CaseResult[];
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const SCORE_LABELS: Record<(typeof SCORE_KEYS)[number], string> = {
  style: 'Style', sameRoom: 'Same room', photoreal: 'Real photo', avoid: 'Avoids', design: 'Design',
};

function card(r: CaseResult, styleNames: Record<string, string>): string {
  const pass = casePasses(r);
  const img = r.outputFile
    ? `<img src="${esc(r.outputFile)}" alt="${esc(`${r.room} restyled as ${r.styleName}`)}" loading="lazy">`
    : '<div class="noimg">No image</div>';
  const scores = r.judge
    ? `<ul class="scores">${SCORE_KEYS.map((k) =>
        `<li class="${r.judge![k] >= 4 ? '' : 'low'}">${SCORE_LABELS[k]} <b>${r.judge![k]}</b></li>`).join('')}</ul>
       <p class="reason">${esc(r.judge.reason)}</p>`
    : '';
  const blind = r.blindGuess === undefined
    ? ''
    : r.blindGuess === r.styleSlug
      ? '<p class="blind ok">Blind test: named correctly</p>'
      : `<p class="blind bad">Blind test: guessed ${esc(styleNames[r.blindGuess] ?? r.blindGuess)}</p>`;
  const failedChecks = r.checks.filter((c) => !c.ok)
    .map((c) => `<p class="why">Check “${esc(c.name)}” failed: ${esc(c.detail)}</p>`).join('');
  const error = r.error ? `<p class="why">${esc(r.error)}</p>` : '';
  const edits = r.edits?.length
    ? `<details class="edits"><summary>Planned edits</summary><ol>${r.edits.map((e) => `<li>${esc(e)}</li>`).join('')}</ol></details>`
    : '';
  const tips = r.tips?.length
    ? `<details class="edits" open><summary>What Marjorie would change</summary><ul>${r.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details>`
    : '';
  return `<figure class="card">
  ${img}
  <figcaption>
    <div class="head"><span class="name">${esc(r.styleName)}</span><span class="badge ${pass ? 'pass' : 'fail'}">${pass ? 'PASS' : 'FAIL'}</span></div>
    ${scores}${blind}${failedChecks}${error}${tips}${edits}
    <p class="meta">${(r.durationMs / 1000).toFixed(1)}s</p>
  </figcaption>
</figure>`;
}

export function renderReport(input: ReportInput): string {
  const s = summarize(input.results);
  const pct = Math.round(s.blindAccuracy * 100);
  const sections = input.rooms.map((room) => {
    const rows = input.results.filter((r) => r.room === room.name);
    return `<section>
  <h2>${esc(room.name)}</h2>
  <div class="grid">
    <figure class="card before"><img src="${esc(room.file)}" alt="${esc(room.name)} before"><figcaption><div class="head"><span class="name">Before</span></div></figcaption></figure>
    ${rows.map((r) => card(r, input.styleNames)).join('\n    ')}
  </div>
</section>`;
  }).join('\n');

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>AI restyle eval — ${esc(input.runAt)}</title>
<style>
  :root { --navy:#1e3a4c; --cream:#f7f3ea; --ivory:#fffdf9; --line:#ddd3c6; --ink:#2c2420; --muted:#6f6157; --ok:#2f6b45; --bad:#a3392f; }
  * { box-sizing: border-box; }
  body { margin:0; padding:32px clamp(16px,4vw,48px); background:var(--cream); color:var(--ink); font:15px/1.5 -apple-system, "Segoe UI", sans-serif; }
  h1 { font: 500 2rem/1.1 Georgia, serif; color:var(--navy); margin:0 0 8px; }
  h2 { font: 500 1.4rem Georgia, serif; color:var(--navy); margin:40px 0 16px; text-transform:capitalize; }
  .summary { display:flex; flex-wrap:wrap; gap:12px 32px; margin:16px 0 8px; font-size:1.05rem; }
  .summary b { color:var(--navy); }
  .verdict { display:inline-block; padding:4px 12px; border-radius:2px; color:#fff; font-weight:600; letter-spacing:.08em; }
  .verdict.pass { background:var(--ok); } .verdict.fail { background:var(--bad); }
  .muted { color:var(--muted); font-size:.85rem; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:16px; }
  .card { margin:0; background:var(--ivory); border:1px solid var(--line); }
  .card img, .noimg { display:block; width:100%; aspect-ratio:9/16; object-fit:cover; background:#eee6da; }
  .noimg { display:grid; place-items:center; color:var(--muted); }
  figcaption { padding:10px 12px 12px; }
  .head { display:flex; justify-content:space-between; align-items:center; gap:8px; }
  .name { font-weight:600; color:var(--navy); }
  .badge { font-size:.72rem; font-weight:700; letter-spacing:.1em; padding:2px 8px; border-radius:2px; color:#fff; }
  .badge.pass { background:var(--ok); } .badge.fail { background:var(--bad); }
  .scores { list-style:none; padding:0; margin:8px 0 4px; display:grid; grid-template-columns:1fr 1fr; gap:2px 8px; font-size:.82rem; color:var(--muted); }
  .scores b { color:var(--ink); } .scores .low b { color:var(--bad); }
  .reason { margin:4px 0; font-size:.85rem; font-style:italic; }
  .blind { margin:4px 0; font-size:.8rem; font-weight:600; } .blind.ok { color:var(--ok); } .blind.bad { color:var(--bad); }
  .why { margin:4px 0; font-size:.82rem; color:var(--bad); }
  .edits { margin:6px 0; font-size:.8rem; } .edits summary { cursor:pointer; color:var(--navy); font-weight:600; } .edits ol, .edits ul { margin:4px 0 0; padding-left:18px; }
  .meta { margin:4px 0 0; font-size:.75rem; color:var(--muted); }
</style></head>
<body>
  <h1>AI restyle eval</h1>
  <p class="muted">${esc(input.runAt)} · image model ${esc(input.imageModel)} · judge ${esc(input.judgeModel)}</p>
  <div class="summary">
    <span class="verdict ${s.failed === 0 && s.blindAccuracy >= BLIND_MIN_ACCURACY ? 'pass' : 'fail'}">${s.failed === 0 && s.blindAccuracy >= BLIND_MIN_ACCURACY ? 'RUN PASSED' : 'RUN FAILED'}</span>
    <span><b>${s.passed} of ${s.total} passed</b> (every score 4+ out of 5, and basic checks)</span>
    <span>Blind style test: <b>${s.blindCorrect} of ${s.blindTotal}</b> named correctly (${pct}%, needs ${BLIND_MIN_ACCURACY * 100}%)</span>
  </div>
${sections}
</body></html>
`;
}
