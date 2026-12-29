import { ALL_PAPERS } from '../data/papers';
import { UNIT_META, TOPICS, COMMAND_WORDS } from '../data/topics';
import { downloadFile } from './resultCode';

export function downloadStandaloneHtmlSimulator() {
  const payload = JSON.stringify({
    meta: UNIT_META,
    topics: TOPICS,
    commandWords: COMMAND_WORDS,
    papers: ALL_PAPERS,
  });

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Cadbury Unit 2 Exam Simulator (Offline Teams Edition)</title>
<style>
  :root{--bg:#f4f7f9;--card:#fff;--ink:#182026;--muted:#4b5c68;--border:#d8e1e8;--blue:#40A5D3;--teal:#4DA994;--green:#56AA4A;}
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--ink);line-height:1.5}
  .grad{background:linear-gradient(180deg,#40A5D3 0%,#4DA994 52%,#56AA4A 100%);color:#fff;padding:24px 16px}
  .logo{display:inline-block;border:1px solid rgba(255,255,255,.9);border-radius:8px;padding:6px 14px;font-size:22px;font-weight:300;letter-spacing:.02em}
  .sub{font-size:11px;letter-spacing:.14em;text-transform:uppercase;margin-top:6px;opacity:.95}
  .wrap{max-width:960px;margin:0 auto;padding:16px}
  .card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:20px;margin-bottom:16px}
  button{cursor:pointer;font-family:inherit;font-size:14px;font-weight:600;border-radius:8px;padding:10px 16px;border:1px solid var(--border);background:#fff;color:var(--ink)}
  button.primary{background:#0f172a;color:#fff;border-color:#0f172a}
  button:focus-visible{outline:2px solid #0284c7;outline-offset:2px}
  input,select,textarea{width:100%;font-family:inherit;font-size:15px;padding:10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:var(--ink)}
  textarea{min-height:92px}
  .row{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
  .opt{display:flex;gap:10px;align-items:flex-start;padding:12px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:8px;cursor:pointer;background:#fff}
  .opt.sel{border-color:#0284c7;background:#e0f2fe}
  .qnav{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
  .qdot{min-width:36px;padding:6px 8px;font-size:13px}
  .qdot.done{background:#dcfce7;border-color:#15803d;color:#14532d}
  .qdot.cur{background:#0f172a;color:#fff;border-color:#0f172a}
  .muted{color:var(--muted);font-size:13px}
  .hidden{display:none}
  .warn{background:#fef3c7;border:1px solid #fcd34d;padding:10px;border-radius:8px;font-size:13px;margin:8px 0}
  .ok{background:#dcfce7;border:1px solid #86efac;padding:12px;border-radius:8px;font-size:14px;margin:8px 0}
  @media print{.noprint{display:none!important}body{background:#fff}.card{border:none;padding:8px 0}}
</style>
</head>
<body>
<header class="grad">
  <div class="wrap" style="padding:0">
    <div class="logo">cadbury sixth form college</div>
    <div class="sub">SERVING THE CITY OF BIRMINGHAM · Young People's Academy · Digital Department</div>
    <div style="font-size:12px;margin-top:4px;opacity:.92">Proud to be part of <strong>THE SANDWELL COLLEGES</strong> · College practice materials — not exam board products.</div>
    <h1 style="margin:12px 0 4px;font-size:26px">BTEC Unit 2: Technology Systems — Exam Simulator</h1>
    <div style="font-size:13px;opacity:.95">Self-contained offline edition · Works from Microsoft Teams Files in Edge or Chrome · No pop-up dialogs</div>
  </div>
</header>
<main class="wrap" id="app"></main>
<script>
const DATA = ${payload};
const SAVE_KEY = 'cadbury_u2_offline_state_v1';
let state = {
  view: 'home',
  studentName: '',
  studentClass: '',
  paperId: 'A',
  mode: 'practice',
  extraTime: 0,
  qIndex: 0,
  answers: {},
  flags: {},
  checked: {},
  secondsLeft: 3600,
  hideClock: false,
  overlay: '#ffffff',
  resultCode: ''
};
try {
  const saved = localStorage.getItem(SAVE_KEY);
  if (saved) state = Object.assign(state, JSON.parse(saved));
} catch(e){}

let timerId = null;
function persist(){ try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch(e){} }
function currentPaper(){ return DATA.papers.find(p => p.id === state.paperId) || DATA.papers[0]; }
function esc(s){ return String(s||'').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

function markQ(q, a){
  if (!a) return { awarded: 0, max: q.marks, est: q.type==='short-text'||q.type==='explain'||q.type==='extended-8', msg: 'Blank answer.' };
  if (q.type === 'mcq-single') {
    const ok = a.selected && a.selected[0] === (q.correctOptions||[])[0];
    return { awarded: ok ? q.marks : 0, max: q.marks, est: false, msg: ok ? 'Correct! ' + q.oneSentenceReason : 'Not quite. ' + q.oneSentenceReason };
  }
  if (q.type === 'mcq-multi') {
    const set = new Set(q.correctOptions||[]);
    const picked = Array.from(new Set(a.selected||[])).slice(0, q.selectCount || set.size);
    const hits = picked.filter(x => set.has(x)).length;
    return { awarded: Math.min(q.marks, hits), max: q.marks, est: false, msg: hits + ' of ' + q.marks + ' right. ' + q.oneSentenceReason };
  }
  if (q.type === 'label-match') {
    let hits = 0;
    (q.slots||[]).forEach(sl => { if (a.mapping && a.mapping[sl.id] === sl.correctLabel) hits++; });
    return { awarded: Math.min(q.marks, hits), max: q.marks, est: false, msg: hits + ' of ' + q.marks + ' labels matched.' };
  }
  if (q.type === 'hotspot') {
    const ok = a.selected && a.selected[0] === (q.correctHotspots||[])[0];
    return { awarded: ok ? q.marks : 0, max: q.marks, est: false, msg: ok ? 'Correct part! ' + q.oneSentenceReason : 'Review diagram. ' + q.tip };
  }
  const txt = String([a.text, a.point, a.reason, a.point2, a.reason2].filter(Boolean).join(' ')).toLowerCase();
  if (q.type === 'short-text') {
    let hits = 0;
    (q.acceptedPoints||[]).forEach(mp => { if (mp.keywords.some(k => txt.includes(k.toLowerCase()))) hits++; });
    return { awarded: Math.min(q.marks, hits), max: q.marks, est: true, msg: 'Estimated ' + Math.min(q.marks, hits) + '/' + q.marks + ' (teacher checks wording).' };
  }
  if (q.type === 'explain') {
    let pts = 0; (q.acceptedPoints||[]).forEach(mp => { if (mp.keywords.some(k => txt.includes(k.toLowerCase()))) pts++; });
    let rsn = 0; (q.reasonConcepts||[]).forEach(mp => { if (mp.keywords.some(k => txt.includes(k.toLowerCase()))) rsn++; });
    const hasLink = /because|so |which means|therefore|this allows|this stops|this prevents/.test(txt) || (a.reason||'').trim().length>6;
    const score = q.expectedPairs===2 ? Math.min(2,pts) + (hasLink ? Math.min(Math.min(2,pts), rsn) : 0) : (pts>=1 ? 1 + (hasLink && rsn>=1 ? 1 : 0) : 0);
    return { awarded: Math.min(q.marks, score), max: q.marks, est: true, msg: 'Estimated ' + Math.min(q.marks, score) + '/' + q.marks + '. Remember Point + linked Reason.' };
  }
  if (q.type === 'extended-8' && q.rubric8) {
    const sA = q.rubric8.sideA.filter(k => txt.includes(k.toLowerCase())).length;
    const sB = q.rubric8.sideB.filter(k => txt.includes(k.toLowerCase())).length;
    const wc = txt.trim() ? txt.trim().split(/\\s+/).length : 0;
    let sc = wc<10 ? 0 : (sA>=2 && sB>=2 && wc>=65 ? 7 : sA>=1 && sB>=1 ? 5 : 2);
    return { awarded: sc, max: 8, est: true, msg: 'Estimated ' + sc + '/8 (teacher confirms level).' };
  }
  return { awarded: 0, max: q.marks, est: true, msg: 'Check model answer.' };
}

function startTimer(){
  if (timerId) clearInterval(timerId);
  timerId = setInterval(() => {
    if (state.view !== 'test' || state.mode !== 'exam') return;
    state.secondsLeft = Math.max(0, state.secondsLeft - 1);
    const el = document.getElementById('clockVal');
    if (el) el.textContent = fmt(state.secondsLeft);
    persist();
    if (state.secondsLeft === 0) finishExam();
  }, 1000);
}
function fmt(s){ const m = Math.floor(s/60); const r = s%60; return m + ':' + String(r).padStart(2,'0'); }

function startTest(){
  const name = document.getElementById('sName')?.value?.trim() || 'Student';
  const cls = document.getElementById('sClass')?.value?.trim() || 'Group';
  const pId = document.getElementById('sPaper')?.value || 'A';
  const mode = document.getElementById('sMode')?.value || 'practice';
  const extra = Number(document.getElementById('sExtra')?.value || 0);
  state = Object.assign(state, {
    view:'test', studentName:name, studentClass:cls, paperId:pId, mode, extraTime:extra,
    qIndex:0, answers:{}, flags:{}, checked:{},
    secondsLeft: Math.round(3600 * (1 + extra/100))
  });
  persist();
  startTimer();
  render();
}

function finishExam(){
  state.view = 'results';
  const p = currentPaper();
  const marks = {};
  let total = 0;
  p.questions.forEach(q => { const r = markQ(q, state.answers[q.id]); marks[q.id] = r; total += r.awarded; });
  const payloadObj = {
    id: 'offline-' + Date.now(),
    studentName: state.studentName, studentClass: state.studentClass,
    mode: state.mode, paperLabel: 'Paper ' + p.id, paperId: p.id,
    extraTimePercent: state.extraTime, submittedAt: new Date().toISOString(),
    questionIds: p.questions.map(q => q.id), answers: state.answers, marks: {},
    totalAwarded: total, totalMax: p.totalMarks,
    grade: total>=p.gradeBoundaries.D2?'Level 2 Distinction (D2)':total>=p.gradeBoundaries.M2?'Level 2 Merit (M2)':total>=p.gradeBoundaries.P2?'Level 2 Pass (P2)':total>=p.gradeBoundaries.L1?'Level 1 Pass (L1)':'Unclassified (U)',
    telemetry: { totalSecondsUsed: Math.round(3600*(1+state.extraTime/100))-state.secondsLeft, timePerQuestion:{}, answerChanges:{}, flags:Object.keys(state.flags).filter(k=>state.flags[k]), helpUsed:[], tabLeaves:0, reopens:0 }
  };
  p.questions.forEach(q => { payloadObj.marks[q.id] = { questionId:q.id, awarded:marks[q.id].awarded, max:q.marks, isEstimate:marks[q.id].est, feedback:marks[q.id].msg, breakdown:[] }; });
  state.resultCode = 'CADDJ-' + btoa(unescape(encodeURIComponent(JSON.stringify(payloadObj)))).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');
  persist();
  render();
}

function render(){
  const root = document.getElementById('app');
  if (state.view === 'home') {
    root.innerHTML = \`
      <div class="card">
        <h2>Start a Unit 2 Mock Exam or Practice Session</h2>
        <p class="muted">We record your name or student number, class, answers, time used and flags inside your report file so your teacher can give feedback.</p>
        <div class="grid" style="margin-top:12px">
          <div><label class="muted">Name or Student Number</label><input id="sName" value="\${esc(state.studentName)}" placeholder="e.g. Aisha Khan" /></div>
          <div><label class="muted">Class / Group</label><input id="sClass" value="\${esc(state.studentClass)}" placeholder="e.g. 12D-ICT" /></div>
          <div><label class="muted">Paper</label><select id="sPaper">\${DATA.papers.map(p=>\`<option value="\${p.id}" \${p.id===state.paperId?'selected':''}>\${esc(p.title)}</option>\`).join('')}</select></div>
          <div><label class="muted">Mode</label><select id="sMode"><option value="practice">Practice (feedback + hints)</option><option value="exam">Exam (60 min timer, marks at end)</option></select></div>
          <div><label class="muted">Extra Time</label><select id="sExtra"><option value="0">Standard (60 min)</option><option value="25">+25% (75 min)</option><option value="50">+50% (90 min)</option></select></div>
        </div>
        <div class="row" style="margin-top:16px">
          <button class="primary" onclick="startTest()">Start Test</button>
          <button onclick="state.view='learn';render()">Open Learn Guide</button>
        </div>
      </div>
      <div class="card">
        <h3>Reading Colour Overlay</h3>
        <div class="row">
          \${[['White','#ffffff'],['Cream','#fdf6e3'],['Soft Blue','#ebf4fa'],['Soft Mint','#edf7f0']].map(([n,c])=>\`<button onclick="state.overlay='\${c}';persist();render()">\${n}</button>\`).join('')}
        </div>
      </div>
    \`;
    return;
  }

  if (state.view === 'learn') {
    root.innerHTML = \`<div class="card"><button onclick="state.view='home';render()">← Back</button><h2>Learn Hub — Key Facts</h2>\${DATA.topics.map(t=>\`<div style="border-top:1px solid var(--border);padding-top:12px;margin-top:12px"><h3>\${esc(t.title)}</h3><ul>\${t.keyFacts.map(f=>\`<li>\${esc(f)}</li>\`).join('')}</ul><div class="warn"><strong>Common mistake:</strong> \${esc(t.commonMistake)}</div></div>\`).join('')}</div>\`;
    return;
  }

  if (state.view === 'results') {
    const p = currentPaper();
    let total = 0;
    const rows = p.questions.map(q => { const r = markQ(q, state.answers[q.id]); total += r.awarded; return { q, r }; });
    root.innerHTML = \`
      <div class="card">
        <div class="row" style="justify-content:space-between">
          <div><h2>Results — Paper \${p.id}</h2><div class="muted">\${esc(state.studentName)} · \${esc(state.studentClass)}</div></div>
          <div style="font-size:28px;font-weight:700">\${total} / \${p.totalMarks}</div>
        </div>
        <div class="row noprint" style="margin-top:12px">
          <button class="primary" onclick="window.print()">Print Report (A4)</button>
          <button onclick="navigator.clipboard?.writeText(state.resultCode)">Copy Result Code</button>
          <button onclick="state.view='home';render()">Back to Start</button>
        </div>
        <div class="noprint" style="margin-top:10px"><label class="muted">Result Code (paste into Teacher Area):</label><textarea readonly>\${esc(state.resultCode)}</textarea></div>
      </div>
      \${rows.map(({q,r})=>\`<div class="card"><strong>Q\${q.number} [\${r.awarded}/\${q.marks}\${r.est?' est.':''}]</strong> — \${esc(q.stem)}<div class="muted" style="margin-top:4px">\${esc(r.msg)}</div><div style="margin-top:6px;font-size:13px"><strong>Model answer:</strong> \${esc(q.modelAnswer)}</div></div>\`).join('')}
    \`;
    return;
  }

  const p = currentPaper();
  const q = p.questions[state.qIndex];
  const ans = state.answers[q.id];
  let inputHtml = '';
  if (q.type === 'mcq-single' || q.type === 'mcq-multi') {
    const sel = (ans && ans.selected) || [];
    inputHtml = (q.options||[]).map(o => \`<div class="opt \${sel.includes(o.id)?'sel':''}" onclick="toggleOpt('\${q.id}','\${o.id}',\${q.type==='mcq-single'?1:(q.selectCount||2)})"><strong>\${o.id.toUpperCase()}.</strong><span>\${esc(o.text)}</span></div>\`).join('');
  } else if (q.type === 'label-match') {
    const m = (ans && ans.mapping) || {};
    inputHtml = (q.slots||[]).map(s => \`<div style="margin-bottom:10px"><label class="muted">\${esc(s.prompt)}</label><select onchange="setLabel('\${q.id}','\${s.id}',this.value)"><option value="">Choose a label...</option>\${(q.wordBank||[]).map(w=>\`<option value="\${esc(w)}" \${m[s.id]===w?'selected':''}>\${esc(w)}</option>\`).join('')}</select></div>\`).join('');
  } else if (q.type === 'hotspot') {
    const sel = (ans && ans.selected) || [];
    inputHtml = '<div class="muted" style="margin-bottom:8px">Choose the matching diagram part:</div>' + (q.hotspots||[]).map(h => \`<div class="opt \${sel.includes(h.id)?'sel':''}" onclick="toggleOpt('\${q.id}','\${h.id}',1)"><span>\${esc(h.label)}</span></div>\`).join('');
  } else {
    const txt = (ans && ans.text) || '';
    inputHtml = \`<textarea oninput="setText('\${q.id}',this.value)" placeholder="Write your answer here...">\${esc(txt)}</textarea>\`;
  }
  const res = state.checked[q.id] ? markQ(q, ans) : null;

  root.innerHTML = \`
    <div class="card noprint" style="padding:12px">
      <div class="row" style="justify-content:space-between">
        <div><strong>Paper \${p.id}</strong> · Question \${q.number} of \${p.questions.length} · \${q.marks} mark(s)</div>
        <div class="row">
          \${state.mode==='exam' && !state.hideClock ? \`<strong id="clockVal">\${fmt(state.secondsLeft)}</strong>\` : ''}
          \${state.mode==='exam' ? \`<button onclick="state.hideClock=!state.hideClock;render()">\${state.hideClock?'Show clock':'Hide clock'}</button>\` : ''}
          <button onclick="state.flags['\${q.id}']=!state.flags['\${q.id}'];persist();render()">\${state.flags[q.id]?'Flagged':'Flag'}</button>
        </div>
      </div>
      <div class="qnav" style="margin-top:10px">\${p.questions.map((qq,i)=>\`<button class="qdot \${i===state.qIndex?'cur':state.answers[qq.id]?'done':''}" onclick="state.qIndex=\${i};persist();render()">\${qq.number}\${state.flags[qq.id]?'*':''}</button>\`).join('')}</div>
    </div>
    <div class="card" style="background:\${state.overlay}">
      <div class="muted">\${esc(q.commandWord)} · \${q.marks} mark(s) · Aim \${q.learningAim}</div>
      \${q.scenario ? \`<p style="margin-top:8px"><em>\${esc(q.scenario)}</em></p>\` : ''}
      <h2 style="margin-top:6px">\${esc(q.stem)}</h2>
      \${state.mode==='practice' ? \`<div class="warn"><strong>Hint:</strong> \${esc(q.hint)}\${q.scaffoldWordBank?\`<br/><strong>Word bank:</strong> \${esc(q.scaffoldWordBank.join(' · '))}\`:''}</div>\` : ''}
      <div style="margin-top:14px">\${inputHtml}</div>
      \${state.mode==='practice' ? \`<div class="row" style="margin-top:12px"><button onclick="state.checked['\${q.id}']=true;persist();render()">Check Answer</button></div>\` : ''}
      \${res ? \`<div class="ok"><strong>\${res.awarded}/\${res.max}\${res.est?' (est.)':''}</strong> — \${esc(res.msg)}<br/><strong>Model answer:</strong> \${esc(q.modelAnswer)}</div>\` : ''}
      <div class="row" style="justify-content:space-between;margin-top:18px">
        <button \${state.qIndex===0?'disabled':''} onclick="state.qIndex--;persist();render()">← Previous</button>
        \${state.qIndex < p.questions.length-1 ? \`<button class="primary" onclick="state.qIndex++;persist();render()">Next →</button>\` : \`<button class="primary" onclick="finishExam()">Finish &amp; See Results</button>\`}
      </div>
    </div>
  \`;
}
function toggleOpt(qid, oid, maxSel){
  const cur = (state.answers[qid]?.selected || []).slice();
  if (maxSel === 1) state.answers[qid] = { kind:'options', selected:[oid] };
  else {
    const i = cur.indexOf(oid);
    if (i >= 0) cur.splice(i,1);
    else if (cur.length < maxSel) cur.push(oid);
    state.answers[qid] = { kind:'options', selected: cur };
  }
  persist(); render();
}
function setLabel(qid, slotId, val){
  const cur = Object.assign({}, state.answers[qid]?.mapping || {});
  cur[slotId] = val;
  state.answers[qid] = { kind:'labels', mapping: cur };
  persist();
}
function setText(qid, val){
  state.answers[qid] = { kind:'text', text: val };
  persist();
}
startTimer();
render();
</script>
</body>
</html>`;

  downloadFile('Cadbury_Unit2_Exam_Simulator_Teams.html', html, 'text/html;charset=utf-8');
}
