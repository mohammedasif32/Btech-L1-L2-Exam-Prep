import { useEffect, useMemo, useState } from 'react';
import { ExamAttempt, QuestionMarkResult } from '../types/dojo';
import { ALL_PAPERS, ALL_QUESTIONS } from '../data/papers';
import { STAGE1_AUDIT_SUMMARY, TOPICS, getGradeFromBoundaries, getShortGrade } from '../data/topics';
import { decodeResultCode, downloadFile } from '../utils/resultCode';
import { runCalibrationReport } from '../utils/calibration';
import { Lock, Upload, Download, Printer, Check, ClipboardCheck } from 'lucide-react';

export function TeacherArea() {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [tab, setTab] = useState<'analytics' | 'submissions' | 'markscheme' | 'stage1' | 'calibration'>('analytics');

  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [classFilter, setClassFilter] = useState('ALL');
  const [paperFilter, setPaperFilter] = useState('ALL');
  const [modeFilter, setModeFilter] = useState('ALL');
  const [codeInput, setCodeInput] = useState('');
  const [importMsg, setImportMsg] = useState('');
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);

  const calibration = useMemo(() => runCalibrationReport(), []);

  const fetchAttempts = async () => {
    try {
      const res = await fetch('/api/attempts');
      if (res.ok) {
        const data = await res.json();
        setAttempts(Array.isArray(data) ? data : []);
      }
    } catch {
      // Fallback to localStorage history
      try {
        const raw = localStorage.getItem('cadbury_unit2_attempt_history_v1');
        if (raw) setAttempts(JSON.parse(raw));
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    if (unlocked) fetchAttempts();
  }, [unlocked]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    try {
      const res = await fetch('/api/teacher/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput }),
      });
      if (res.ok) {
        setUnlocked(true);
      } else {
        const body = await res.json().catch(() => ({}));
        setPinError(body.error || 'Incorrect PIN. Please try again.');
      }
    } catch {
      setPinError('Could not verify PIN right now.');
    }
  };

  const handleImportCode = async () => {
    setImportMsg('');
    const decoded = decodeResultCode(codeInput);
    if (!decoded) {
      setImportMsg('Invalid result code. Copy the full text starting with CADDJ-.');
      return;
    }
    try {
      await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(decoded),
      });
      setAttempts((prev) => [decoded, ...prev.filter((a) => a.id !== decoded.id)]);
      setCodeInput('');
      setImportMsg(`Imported ${decoded.studentName} (${decoded.paperLabel}) successfully.`);
    } catch {
      setAttempts((prev) => [decoded, ...prev.filter((a) => a.id !== decoded.id)]);
      setImportMsg(`Loaded ${decoded.studentName} locally.`);
    }
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ExamAttempt;
        if (!parsed.id || !parsed.studentName || !parsed.marks) {
          setImportMsg('File does not match a Cadbury report JSON format.');
          return;
        }
        await fetch('/api/attempts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed),
        }).catch(() => {});
        setAttempts((prev) => [parsed, ...prev.filter((a) => a.id !== parsed.id)]);
        setImportMsg(`Imported report file for ${parsed.studentName}.`);
      } catch {
        setImportMsg('Could not read that JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const saveTeacherUpdate = async (att: ExamAttempt) => {
    // Recompute total with teacher overrides
    let totalAwarded = 0;
    let totalMax = 0;
    for (const m of Object.values(att.marks)) {
      totalAwarded += m.teacherMark ?? m.awarded;
      totalMax += m.max;
    }
    const pObj = ALL_PAPERS.find((p) => p.id === att.paperId);
    const updated: ExamAttempt = {
      ...att,
      totalAwarded,
      totalMax,
      grade: getGradeFromBoundaries(totalAwarded, totalMax, pObj?.gradeBoundaries),
      teacherReviewed: true,
    };
    setAttempts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    await fetch(`/api/attempts/${updated.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    }).catch(() => {});
  };

  const filtered = useMemo(() => {
    return attempts.filter((a) => {
      if (classFilter !== 'ALL' && a.studentClass !== classFilter) return false;
      if (paperFilter !== 'ALL' && a.paperId !== paperFilter) return false;
      if (modeFilter !== 'ALL' && a.mode !== modeFilter) return false;
      return true;
    });
  }, [attempts, classFilter, paperFilter, modeFilter]);

  const classList = useMemo(() => Array.from(new Set(attempts.map((a) => a.studentClass))).sort(), [attempts]);
  const paperList = useMemo(() => Array.from(new Set(attempts.map((a) => a.paperId))).sort(), [attempts]);

  const exportCsv = () => {
    const header = ['Student', 'Class', 'Paper', 'Mode', 'Score', 'Max', 'Percent', 'Grade', 'Time(s)', 'TabLeaves', 'Reopens', 'Flags', 'HelpUsed', 'TeacherComment'];
    const rows = filtered.map((a) => [
      a.studentName,
      a.studentClass,
      a.paperLabel,
      a.mode,
      a.totalAwarded,
      a.totalMax,
      a.totalMax ? Math.round((a.totalAwarded / a.totalMax) * 100) : 0,
      getShortGrade(a.grade),
      a.telemetry.totalSecondsUsed,
      a.telemetry.tabLeaves,
      a.telemetry.reopens,
      a.telemetry.flags.length,
      a.telemetry.helpUsed.length,
      (a.teacherComment || '').replace(/"/g, '""'),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.map((v) => `"${v}"`).join(','))].join('\n');
    downloadFile('Cadbury_Unit2_Teacher_Export.csv', csv, 'text/csv;charset=utf-8');
  };

  // Hardest questions & common wrong distractors
  const itemInsights = useMemo(() => {
    const stats: Record<string, { id: string; num: number; stem: string; pctSum: number; count: number; wrongPicks: Record<string, number> }> = {};
    for (const a of filtered) {
      for (const qid of a.questionIds) {
        const q = ALL_QUESTIONS.find((x) => x.id === qid);
        const m = a.marks[qid];
        if (!q || !m) continue;
        if (!stats[qid]) stats[qid] = { id: qid, num: q.number, stem: q.stem, pctSum: 0, count: 0, wrongPicks: {} };
        const score = m.teacherMark ?? m.awarded;
        stats[qid].pctSum += m.max > 0 ? score / m.max : 0;
        stats[qid].count += 1;
        const ans = a.answers[qid];
        if (q.type === 'mcq-single' && ans?.kind === 'options' && ans.selected[0] && ans.selected[0] !== q.correctOptions?.[0]) {
          const picked = ans.selected[0].toUpperCase();
          stats[qid].wrongPicks[picked] = (stats[qid].wrongPicks[picked] ?? 0) + 1;
        }
      }
    }
    return Object.values(stats)
      .map((s) => ({
        ...s,
        avgPct: s.count ? Math.round((s.pctSum / s.count) * 100) : 0,
        topWrong: Object.entries(s.wrongPicks).sort((a, b) => b[1] - a[1])[0]?.[0] || '—',
      }))
      .sort((a, b) => a.avgPct - b.avgPct)
      .slice(0, 6);
  }, [filtered]);

  if (!unlocked) {
    return (
      <section className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-8 space-y-5 mt-6">
        <div className="flex items-center gap-3">
          <Lock className="w-5 h-5 text-slate-700" />
          <h2 className="text-xl font-semibold text-slate-900">Teacher Area</h2>
        </div>
        <p className="text-sm text-slate-600">
          Enter the Digital Department PIN to review student attempts, adjust marks, import Teams report files, inspect full mark schemes, and check Stage 1 &amp; Stage 3 analysis.
        </p>
        <form onSubmit={handleUnlock} className="space-y-3">
          <label htmlFor="teacher-pin" className="block text-xs font-semibold text-slate-700">
            Staff PIN
          </label>
          <input
            id="teacher-pin"
            type="password"
            inputMode="numeric"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="••••"
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-lg font-mono tracking-[0.2em] text-center text-slate-900"
          />
          <button
            type="submit"
            className="w-full px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
          >
            Unlock Teacher Area
          </button>
          {pinError && (
            <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {pinError}
            </p>
          )}
        </form>
        <p className="text-xs text-slate-500">Default demo PIN for review: <span className="font-mono font-semibold">2026</span> (override with <span className="font-mono">TEACHER_PIN</span> env var).</p>
      </section>
    );
  }

  const avgPct =
    filtered.length > 0
      ? Math.round(
          filtered.reduce((s, a) => s + (a.totalMax > 0 ? (a.totalAwarded / a.totalMax) * 100 : 0), 0) /
            filtered.length
        )
      : 0;

  const selectedAttempt = attempts.find((a) => a.id === selectedAttemptId) || null;

  return (
    <section className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
          {[
            ['analytics', 'Class Analytics'],
            ['submissions', `Submissions (${attempts.length})`],
            ['markscheme', 'Mark Schemes'],
            ['stage1', 'Stage 1 Analysis'],
            ['calibration', 'Stage 3 Calibration (50 Qs)'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id as typeof tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Print View
          </button>
          <button
            type="button"
            onClick={() => setUnlocked(false)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600 hover:bg-slate-50"
          >
            Lock
          </button>
        </div>
      </div>

      {/* Import bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end no-print">
        <div className="lg:col-span-6">
          <label htmlFor="code-import" className="block text-xs font-semibold text-slate-700 mb-1">
            Import Result Code (from student or Teams HTML)
          </label>
          <div className="flex gap-2">
            <input
              id="code-import"
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="Paste CADDJ-..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900"
            />
            <button
              type="button"
              onClick={handleImportCode}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
            >
              Import Code
            </button>
          </div>
        </div>
        <div className="lg:col-span-3">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Import Report JSON File</label>
          <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-400 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Choose .json file
            <input type="file" accept=".json,application/json" onChange={handleFileImport} className="hidden" />
          </label>
        </div>
        <div className="lg:col-span-3 text-xs text-emerald-800 min-h-[20px]">{importMsg}</div>
      </div>

      {/* Filters */}
      {(tab === 'analytics' || tab === 'submissions') && (
        <div className="flex flex-wrap gap-3 items-center no-print">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label="Filter by class"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
          >
            <option value="ALL">All classes</option>
            {classList.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            value={paperFilter}
            onChange={(e) => setPaperFilter(e.target.value)}
            aria-label="Filter by paper"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
          >
            <option value="ALL">All papers</option>
            {paperList.map((p) => <option key={p} value={p}>Paper {p}</option>)}
          </select>
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            aria-label="Filter by mode"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
          >
            <option value="ALL">Exam &amp; Practice</option>
            <option value="exam">Exam only</option>
            <option value="practice">Practice only</option>
          </select>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xs text-slate-500">Filtered Attempts</p>
              <p className="font-mono text-3xl font-bold text-slate-900 mt-1 tabular-nums">{filtered.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xs text-slate-500">Class Average</p>
              <p className="font-mono text-3xl font-bold text-slate-900 mt-1 tabular-nums">{avgPct}%</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <p className="text-xs text-slate-500">Needs Teacher Review</p>
              <p className="font-mono text-3xl font-bold text-amber-700 mt-1 tabular-nums">
                {filtered.filter((a) => !a.teacherReviewed).length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto">
              <h3 className="text-base font-semibold text-slate-900 mb-3">Hardest Questions &amp; Most-Chosen Wrong Option</h3>
              {itemInsights.length === 0 ? (
                <p className="text-sm text-slate-500">No submissions yet. Students finishing the simulator appear here automatically, or import a report file/code above.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                      <th className="py-2 pr-2 font-medium">Question</th>
                      <th className="py-2 px-2 font-medium">Avg Score</th>
                      <th className="py-2 pl-2 font-medium">Top Wrong</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {itemInsights.map((it) => (
                      <tr key={it.id}>
                        <td className="py-2.5 pr-2 text-slate-800">
                          <span className="font-mono text-xs font-bold mr-1.5">{it.id}</span>
                          <span className="text-xs text-slate-600 line-clamp-1">{it.stem}</span>
                        </td>
                        <td className="py-2.5 px-2 font-mono font-semibold tabular-nums">{it.avgPct}%</td>
                        <td className="py-2.5 pl-2 font-mono text-xs text-red-700">{it.topWrong}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-3">Who Needs Help With What</h3>
              {filtered.length === 0 ? (
                <p className="text-sm text-slate-500">Waiting for student submissions.</p>
              ) : (
                <ul className="space-y-3 text-sm divide-y divide-slate-100">
                  {filtered.slice(0, 8).map((a) => {
                    const weakNames = TOPICS.filter((t) => {
                      const tqs = a.questionIds
                        .map((id) => ALL_QUESTIONS.find((q) => q.id === id))
                        .filter((q) => q && q.topicId === t.id);
                      const max = tqs.reduce((s, q) => s + (a.marks[q!.id]?.max ?? 0), 0);
                      const got = tqs.reduce((s, q) => s + (a.marks[q!.id]?.teacherMark ?? a.marks[q!.id]?.awarded ?? 0), 0);
                      return max >= 3 && got / max < 0.5;
                    }).map((t) => t.shortTitle);
                    return (
                      <li key={a.id} className="pt-2.5 flex justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">{a.studentName}</p>
                          <p className="text-xs text-slate-600">
                            {weakNames.length ? weakNames.join(', ') : 'No topics below 50%'}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold text-slate-700 tabular-nums whitespace-nowrap">
                          {getShortGrade(a.grade)} · {a.totalAwarded}/{a.totalMax}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'submissions' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto">
            <h3 className="text-base font-semibold text-slate-900 mb-3">Student Submissions &amp; Telemetry</h3>
            {filtered.length === 0 ? (
              <p className="text-sm text-slate-500">No submissions match your filters.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                    <th className="py-2 pr-3 font-medium">Student</th>
                    <th className="py-2 px-2 font-medium">Class</th>
                    <th className="py-2 px-2 font-medium">Paper</th>
                    <th className="py-2 px-2 font-medium">Score</th>
                    <th className="py-2 px-2 font-medium">Time</th>
                    <th className="py-2 px-2 font-medium">Leaves/Reopens</th>
                    <th className="py-2 px-2 font-medium">Flags/Help</th>
                    <th className="py-2 pl-2 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {filtered.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">{a.studentName}</td>
                      <td className="py-2.5 px-2 text-slate-700">{a.studentClass}</td>
                      <td className="py-2.5 px-2 text-slate-700">{a.paperLabel} ({a.mode})</td>
                      <td className="py-2.5 px-2 font-mono font-bold text-slate-900">
                        {a.totalAwarded}/{a.totalMax} ({getShortGrade(a.grade)})
                      </td>
                      <td className="py-2.5 px-2 text-xs text-slate-600">{Math.round(a.telemetry.totalSecondsUsed / 60)}m</td>
                      <td className="py-2.5 px-2 text-xs text-slate-600">{a.telemetry.tabLeaves} / {a.telemetry.reopens}</td>
                      <td className="py-2.5 px-2 text-xs text-slate-600">{a.telemetry.flags.length} / {a.telemetry.helpUsed.length}</td>
                      <td className="py-2.5 pl-2">
                        <button
                          type="button"
                          onClick={() => setSelectedAttemptId(selectedAttemptId === a.id ? null : a.id)}
                          className="text-xs font-semibold text-sky-700 hover:underline whitespace-nowrap"
                        >
                          {selectedAttemptId === a.id ? 'Close' : 'Mark & Comment'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {selectedAttempt && (
            <div className="bg-white rounded-2xl border border-sky-300 p-6 space-y-5">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <h4 className="text-lg font-semibold text-slate-900">
                    Reviewing: {selectedAttempt.studentName} — {selectedAttempt.paperLabel}
                  </h4>
                  <p className="text-xs text-slate-500">Adjust any mark below or accept estimated marks, add a comment, then save.</p>
                </div>
                <button
                  type="button"
                  onClick={() => saveTeacherUpdate(selectedAttempt)}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Save Teacher Marks
                </button>
              </div>

              <textarea
                value={selectedAttempt.teacherComment || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setAttempts((prev) =>
                    prev.map((a) => (a.id === selectedAttempt.id ? { ...a, teacherComment: val } : a))
                  );
                }}
                placeholder="Write encouraging feedback and one clear target..."
                className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900 min-h-[76px]"
              />

              <div className="divide-y divide-slate-200">
                {selectedAttempt.questionIds.map((qid) => {
                  const q = ALL_QUESTIONS.find((x) => x.id === qid);
                  const m: QuestionMarkResult | undefined = selectedAttempt.marks[qid];
                  const ans = selectedAttempt.answers[qid];
                  if (!q || !m) return null;
                  return (
                    <div key={qid} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-900">
                          Q{q.number} [{m.max}m] · {q.stem}
                        </p>
                        {ans?.kind === 'text' && (
                          <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded p-2 mt-1 whitespace-pre-wrap">
                            {[ans.text, ans.pointText, ans.reasonText, ans.point2Text, ans.reason2Text].filter(Boolean).join(' | ') || '— Blank —'}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <label className="text-xs text-slate-500">Mark:</label>
                        <input
                          type="number"
                          min={0}
                          max={m.max}
                          value={m.teacherMark ?? m.awarded}
                          onChange={(e) => {
                            const nextVal = Math.max(0, Math.min(m.max, Number(e.target.value)));
                            setAttempts((prev) =>
                              prev.map((a) =>
                                a.id === selectedAttempt.id
                                  ? {
                                      ...a,
                                      marks: {
                                        ...a.marks,
                                        [qid]: { ...m, teacherMark: nextVal, acceptedEstimate: true },
                                      },
                                    }
                                  : a
                              )
                            );
                          }}
                          className="w-16 rounded border border-slate-300 px-2 py-1 text-sm font-mono tabular-nums"
                        />
                        <span className="text-xs text-slate-500">/{m.max}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'markscheme' && (
        <div className="space-y-6">
          {ALL_PAPERS.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h3 className="text-lg font-semibold text-slate-900">{p.title}</h3>
              <p className="text-xs text-slate-500">
                D2 {p.gradeBoundaries.D2}+ · M2 {p.gradeBoundaries.M2}+ · P2 {p.gradeBoundaries.P2}+ · L1 {p.gradeBoundaries.L1}+
              </p>
              <div className="divide-y divide-slate-100">
                {p.questions.map((q) => (
                  <div key={q.id} className="py-2.5 text-sm">
                    <p className="font-semibold text-slate-900">
                      Q{q.number} [{q.marks}m · {q.commandWord}] — {q.stem}
                    </p>
                    <p className="text-xs text-emerald-900 mt-1">
                      <strong>Answer:</strong> {q.modelAnswer}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      <strong>Common error:</strong> {q.commonMistake}
                    </p>
                    {q.rubric8 && (
                      <div className="mt-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 space-y-1">
                        <p><strong>L1:</strong> {q.rubric8.level1}</p>
                        <p><strong>L2:</strong> {q.rubric8.level2}</p>
                        <p><strong>L3:</strong> {q.rubric8.level3}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'stage1' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-lg font-semibold text-slate-900">Stage 1 Audit Summary</h3>
            <p className="text-sm text-slate-700"><strong>Source files received:</strong> {STAGE1_AUDIT_SUMMARY.filesReceived}</p>
            <p className="text-sm text-slate-700"><strong>Action taken:</strong> {STAGE1_AUDIT_SUMMARY.actionTaken}</p>
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-1.5">Modernisation Updates</h4>
              <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                {STAGE1_AUDIT_SUMMARY.modernisationNotes.map((n, i) => <li key={i}>{n}</li>)}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-1.5">Five-Paper Blueprint</h4>
              <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
                {STAGE1_AUDIT_SUMMARY.paperPlan.map((n, i) => <li key={i}>{n}</li>)}
              </ul>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto">
            <h3 className="text-base font-semibold text-slate-900 mb-3">Question-by-Question Stage 1 Register (90 Questions)</h3>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-2 pr-2 font-medium">ID</th>
                  <th className="py-2 px-2 font-medium">Topic / Aim</th>
                  <th className="py-2 px-2 font-medium">Command</th>
                  <th className="py-2 px-2 font-medium">Marks</th>
                  <th className="py-2 px-2 font-medium">What It Tests</th>
                  <th className="py-2 pl-2 font-medium">Examiner / Modernisation Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ALL_QUESTIONS.map((q) => (
                  <tr key={q.id}>
                    <td className="py-2 pr-2 font-mono font-bold text-slate-900 whitespace-nowrap">{q.id}</td>
                    <td className="py-2 px-2 whitespace-nowrap">{q.topicId} (Aim {q.learningAim})</td>
                    <td className="py-2 px-2 whitespace-nowrap">{q.commandWord}</td>
                    <td className="py-2 px-2 font-mono tabular-nums">{q.marks}</td>
                    <td className="py-2 px-2 text-slate-700">{q.stage1.whatItTested}</td>
                    <td className="py-2 pl-2 text-slate-600">
                      {q.stage1.examinerNote}
                      {q.stage1.modernisedNote ? ` · ${q.stage1.modernisedNote}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'calibration' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-emerald-700" />
                <h3 className="text-lg font-semibold text-slate-900">Stage 3 Marking Calibration — 50 Realistic Student Answers</h3>
              </div>
              <p className="text-sm text-slate-600 mt-1">
                Compares independent teacher marks against the simulator&apos;s live marking engine across weak, middle and strong answers.
              </p>
            </div>
            <div className="flex gap-6 tabular-nums">
              <div>
                <p className="text-xs text-slate-500">Exact Match</p>
                <p className="font-mono text-2xl font-bold text-emerald-700">
                  {calibration.exact}/{calibration.total}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Within 1 Mark</p>
                <p className="font-mono text-2xl font-bold text-sky-700">
                  {calibration.withinOne}/{calibration.total}
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-2 pr-2 font-medium">Case</th>
                  <th className="py-2 px-2 font-medium">Question</th>
                  <th className="py-2 px-2 font-medium">Level</th>
                  <th className="py-2 px-2 font-medium">Teacher</th>
                  <th className="py-2 px-2 font-medium">Simulator</th>
                  <th className="py-2 px-2 font-medium">Diff</th>
                  <th className="py-2 pl-2 font-medium">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {calibration.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-2 font-mono">{r.id}</td>
                    <td className="py-2 px-2 font-mono font-semibold">{r.questionId}</td>
                    <td className="py-2 px-2">{r.studentLevel}</td>
                    <td className="py-2 px-2 font-mono font-bold">{r.teacherMark}/{r.max}</td>
                    <td className="py-2 px-2 font-mono font-bold">{r.simMark}/{r.max}</td>
                    <td className={`py-2 px-2 font-mono font-bold ${r.diff === 0 ? 'text-emerald-700' : r.diff === 1 ? 'text-amber-700' : 'text-red-700'}`}>
                      {r.diff === 0 ? 'Exact' : `±${r.diff}`}
                    </td>
                    <td className="py-2 pl-2 text-slate-600">{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
