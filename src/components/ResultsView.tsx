import { useMemo, useState } from 'react';
import { ExamAttempt, Question } from '../types/dojo';
import { LEARNING_AIMS, TOPICS, UNIT_META } from '../data/topics';
import { encodeResultCode, downloadFile } from '../utils/resultCode';
import { CadburyLogoLockup } from './BrandMark';
import { Printer, Download, Copy, Check, RotateCcw, ArrowRight } from 'lucide-react';

interface ResultsViewProps {
  attempt: ExamAttempt;
  questions: Question[];
  previousAttempts: ExamAttempt[];
  onStartWeakAreas: (topicIds: string[]) => void;
  onBackHome: () => void;
  onUpdateStudentResponse?: (resp: string) => void;
}

export function ResultsView({
  attempt,
  questions,
  previousAttempts,
  onStartWeakAreas,
  onBackHome,
  onUpdateStudentResponse,
}: ResultsViewProps) {
  const [copied, setCopied] = useState(false);
  const [studentResp, setStudentResp] = useState(attempt.studentResponse || '');
  const resultCode = useMemo(() => encodeResultCode(attempt), [attempt]);

  // Topic breakdown (only judge topics with >= 3 marks tested)
  const topicStats = useMemo(() => {
    return TOPICS.map((t) => {
      const tqs = questions.filter((q) => q.topicId === t.id);
      const max = tqs.reduce((s, q) => s + (attempt.marks[q.id]?.max ?? 0), 0);
      const awarded = tqs.reduce((s, q) => {
        const m = attempt.marks[q.id];
        return s + (m ? m.teacherMark ?? m.awarded : 0);
      }, 0);
      const pct = max > 0 ? Math.round((awarded / max) * 100) : 0;
      const judged = max >= 3;
      const status = !judged
        ? 'Not judged (<3m)'
        : pct >= 70
          ? 'Secure'
          : pct >= 50
            ? 'Developing'
            : 'Needs work';
      return {
        topic: t,
        awarded,
        max,
        lost: max - awarded,
        pct,
        judged,
        status,
        qNums: tqs.map((q) => q.number),
      };
    })
      .filter((s) => s.max > 0)
      .sort((a, b) => b.lost - a.lost);
  }, [questions, attempt]);

  const aimStats = useMemo(() => {
    return (['A', 'B', 'C'] as const).map((aim) => {
      const aqs = questions.filter((q) => q.learningAim === aim);
      const max = aqs.reduce((s, q) => s + (attempt.marks[q.id]?.max ?? 0), 0);
      const awarded = aqs.reduce((s, q) => {
        const m = attempt.marks[q.id];
        return s + (m ? m.teacherMark ?? m.awarded : 0);
      }, 0);
      return { aim, title: LEARNING_AIMS[aim].title, awarded, max, pct: max ? Math.round((awarded / max) * 100) : 0 };
    }).filter((a) => a.max > 0);
  }, [questions, attempt]);

  const weakTopicIds = topicStats
    .filter((s) => s.judged && s.pct < 70)
    .map((s) => s.topic.id);

  const secureTopics = topicStats.filter((s) => s.judged && s.pct >= 70);
  const needsWorkTopics = topicStats.filter((s) => s.judged && s.pct < 50);

  const targetSeconds = attempt.totalMax * UNIT_META.minutesPerMark * 60;
  const pctTotal = attempt.totalMax ? Math.round((attempt.totalAwarded / attempt.totalMax) * 100) : 0;

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(resultCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadJson = () => {
    const safeName = attempt.studentName.replace(/[^a-z0-9]/gi, '_') || 'student';
    downloadFile(`Cadbury_Unit2_${safeName}_${attempt.paperId}.json`, JSON.stringify(attempt, null, 2));
  };

  return (
    <div className="space-y-6">
      {/* Print-only branded header */}
      <div className="print-only cadbury-gradient p-5 rounded-lg mb-4">
        <CadburyLogoLockup compact />
        <p className="text-white text-sm font-semibold mt-2">{UNIT_META.unit} — Student Feedback Report</p>
      </div>

      {/* Summary banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 print-break-inside-avoid">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-xs text-slate-500">
              {attempt.paperLabel} · {attempt.mode === 'exam' ? 'Exam Mode' : 'Practice Mode (first try counted)'} · Extra time {attempt.extraTimePercent}%
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">
              {attempt.studentName} <span className="text-slate-400 font-normal">·</span> {attempt.studentClass}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Completed {new Date(attempt.submittedAt).toLocaleDateString('en-GB')} · Time used:{' '}
              <span className="tabular-nums font-medium">
                {Math.floor(attempt.telemetry.totalSecondsUsed / 60)}m {attempt.telemetry.totalSecondsUsed % 60}s
              </span>{' '}
              (target {Math.round(targetSeconds / 60)}m at 1.2 min/mark)
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="font-mono text-4xl font-bold text-slate-900 tabular-nums">
              {attempt.totalAwarded} / {attempt.totalMax}
            </div>
            <p className="text-sm font-semibold text-sky-800 mt-0.5">{attempt.grade} ({pctTotal}%)</p>
            <p className="text-xs text-slate-500 mt-0.5">Written answers are estimates until checked by a teacher.</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2.5 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            Print Report (A4)
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Save Report File
          </button>
          <button
            type="button"
            onClick={handleCopyCode}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 flex items-center gap-2"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy Result Code'}
          </button>
          {weakTopicIds.length > 0 && (
            <button
              type="button"
              onClick={() => onStartWeakAreas(weakTopicIds)}
              className="px-4 py-2 rounded-lg cadbury-gradient-horizontal text-white text-sm font-semibold hover:opacity-95 flex items-center gap-2"
            >
              Practise Weak Areas
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onBackHome}
            className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            New Test
          </button>
        </div>
      </div>

      {/* WWW / EBI / Targets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print-break-inside-avoid">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-emerald-800">What Went Well</h3>
          <p className="text-sm text-slate-700 mt-2">
            {secureTopics.length > 0
              ? `Secure (70%+) in: ${secureTopics.map((s) => s.topic.shortTitle).join(', ')}. Keep locking in those marks!`
              : 'You completed the paper and attempted the core questions. Now build up confidence topic by topic.'}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-amber-800">Even Better If</h3>
          <p className="text-sm text-slate-700 mt-2">
            {needsWorkTopics.length > 0
              ? `Priority topics below 50%: ${needsWorkTopics.map((s) => s.topic.shortTitle).join(', ')}. Always pair each point with a linked reason.`
              : 'Check Q15–Q18 written answers to ensure every point uses "because", "so" or "which means" for the extra mark.'}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-sky-800">Clear Next Targets</h3>
          <ul className="text-sm text-slate-700 mt-2 space-y-1 list-disc pl-4">
            {topicStats.slice(0, 2).filter((s) => s.lost > 0).map((s) => (
              <li key={s.topic.id}>
                Revise <strong>{s.topic.shortTitle}</strong> ({s.lost} marks lost on Q{s.qNums.join(', Q')}).
              </li>
            ))}
            <li>Aim for 1.2 min per mark in exam timing.</li>
          </ul>
        </div>
      </div>

      {/* Topic & Learning Aim Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 print-break-inside-avoid">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto">
          <h3 className="text-base font-semibold text-slate-900 mb-3">Marks by Topic &amp; Weak Areas</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                <th className="py-2 pr-3 font-medium">Topic</th>
                <th className="py-2 px-2 font-medium">Score</th>
                <th className="py-2 px-2 font-medium">Lost</th>
                <th className="py-2 px-2 font-medium">Level</th>
                <th className="py-2 pl-2 font-medium">Questions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {topicStats.map((s) => (
                <tr key={s.topic.id}>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">{s.topic.shortTitle}</td>
                  <td className="py-2.5 px-2 font-mono text-slate-800">
                    {s.awarded}/{s.max} ({s.pct}%)
                  </td>
                  <td className="py-2.5 px-2 text-slate-700">{s.lost}</td>
                  <td className="py-2.5 px-2">
                    <span
                      className={`text-xs font-semibold ${
                        s.status === 'Secure'
                          ? 'text-emerald-700'
                          : s.status === 'Developing'
                            ? 'text-amber-700'
                            : s.status === 'Needs work'
                              ? 'text-red-700'
                              : 'text-slate-500'
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="py-2.5 pl-2 text-xs text-slate-600">Q{s.qNums.join(', Q')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900">By Learning Aim</h3>
          {aimStats.map((a) => (
            <div key={a.aim}>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Aim {a.aim}</span>
                <span className="font-mono tabular-nums">{a.awarded}/{a.max} ({a.pct}%)</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full cadbury-gradient-horizontal"
                  style={{ width: `${a.pct}%` }}
                />
              </div>
            </div>
          ))}
          {previousAttempts.length > 1 && (
            <div className="pt-3 border-t border-slate-200">
              <h4 className="text-xs font-semibold text-slate-700 mb-2">Progress Over Time</h4>
              <ul className="space-y-1 text-xs text-slate-600 tabular-nums">
                {previousAttempts.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex justify-between">
                    <span>{p.paperLabel} ({new Date(p.submittedAt).toLocaleDateString('en-GB')})</span>
                    <span className="font-mono font-semibold text-slate-800">{p.totalAwarded}/{p.totalMax}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Question-by-question breakdown */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900">Question-by-Question Feedback</h3>
        <div className="divide-y divide-slate-200">
          {questions.map((q) => {
            const m = attempt.marks[q.id];
            const ans = attempt.answers[q.id];
            const sec = attempt.telemetry.timePerQuestion[q.id] ?? 0;
            const targetSec = Math.round(q.marks * UNIT_META.minutesPerMark * 60);
            const shownMark = m?.teacherMark ?? m?.awarded ?? 0;
            return (
              <div key={q.id} className="py-4 print-break-inside-avoid">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900 text-sm">
                    Q{q.number}. {q.commandWord} · {q.marks} mark{q.marks > 1 ? 's' : ''}
                    <span className="font-normal text-slate-500 ml-2">
                      ({sec}s / target {targetSec}s)
                    </span>
                  </p>
                  <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {shownMark}/{q.marks}
                    {m?.isEstimate && m.teacherMark === undefined ? ' (est.)' : ''}
                  </span>
                </div>
                <p className="text-sm text-slate-700 mt-1">{q.stem}</p>
                {ans?.kind === 'text' && (
                  <div className="mt-2 p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-wrap">
                    <span className="text-xs font-semibold text-slate-500 block mb-1">Your written answer:</span>
                    {[ans.text, ans.pointText, ans.reasonText, ans.point2Text, ans.reason2Text].filter(Boolean).join('\n') || '— Blank —'}
                  </div>
                )}
                {m && (
                  <p className="text-xs text-slate-600 mt-2">
                    <strong>Feedback:</strong> {m.feedback}
                  </p>
                )}
                <p className="text-xs text-emerald-900 mt-1">
                  <strong>Model answer:</strong> {q.modelAnswer}
                </p>
                <div className="print-only mt-2 border border-slate-400 rounded p-2 text-xs text-slate-700">
                  Teacher mark: _____ / {q.marks} &nbsp;&nbsp; Comment: _______________________________________
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Teacher comment & student response */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print-break-inside-avoid">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900">Teacher Comment</h3>
          <p className="text-sm text-slate-700 mt-2 min-h-[56px]">
            {attempt.teacherComment || 'Space for teacher feedback after reviewing estimated marks.'}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <label htmlFor="student-resp" className="text-sm font-semibold text-slate-900 block">
            Student Response / Action Plan
          </label>
          <textarea
            id="student-resp"
            value={studentResp}
            onChange={(e) => {
              setStudentResp(e.target.value);
              onUpdateStudentResponse?.(e.target.value);
            }}
            placeholder="Write one thing you will improve before your next paper..."
            className="w-full mt-2 min-h-[72px] rounded-lg border border-slate-300 p-2.5 text-sm text-slate-900"
          />
        </div>
      </div>
    </div>
  );
}
