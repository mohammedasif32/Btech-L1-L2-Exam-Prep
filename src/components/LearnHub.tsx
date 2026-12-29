import { useState } from 'react';
import { COMMAND_WORDS, LEARNING_AIMS, TOPICS } from '../data/topics';

const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1];

export function LearnHub() {
  const [aimFilter, setAimFilter] = useState<'ALL' | 'A' | 'B' | 'C'>('ALL');
  const [bits, setBits] = useState<number[]>([0, 0, 1, 0, 1, 0, 1, 0]);

  const decimalValue = bits.reduce((sum, b, i) => sum + b * WEIGHTS[i], 0);
  const filtered = aimFilter === 'ALL' ? TOPICS : TOPICS.filter((t) => t.learningAim === aimFilter);

  const toggleBit = (idx: number) => {
    setBits((prev) => prev.map((b, i) => (i === idx ? (b ? 0 : 1) : b)));
  };

  return (
    <section className="space-y-8">
      {/* Interactive 8-bit Binary Lab */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">Interactive Warm-Up · Learning Aim B</p>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 mt-0.5">
              8-Bit Binary Place Value Lab
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Click any bit below to flip between 0 and 1 and watch the denary total update live.
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-500">Denary Total</p>
            <p className="font-mono text-3xl font-bold text-slate-900 tabular-nums">{decimalValue}</p>
          </div>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {WEIGHTS.map((w, i) => (
            <button
              key={w}
              type="button"
              onClick={() => toggleBit(i)}
              aria-pressed={bits[i] === 1}
              className={`rounded-xl border-2 p-3 text-center transition-colors ${
                bits[i] === 1
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="block text-[11px] font-semibold opacity-80 tabular-nums">{w}</span>
              <span className="block font-mono text-2xl font-bold mt-1">{bits[i]}</span>
            </button>
          ))}
        </div>
        <p className="text-xs font-mono text-slate-600 tabular-nums">
          {bits.join('')} ={' '}
          {WEIGHTS.filter((_, i) => bits[i] === 1).length > 0
            ? `${WEIGHTS.filter((_, i) => bits[i] === 1).join(' + ')} = ${decimalValue}`
            : '0'}
        </p>
      </div>

      {/* Topic cards */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold text-slate-900">Topic Revision Cards</h2>
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['ALL', 'A', 'B', 'C'] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAimFilter(a)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  aimFilter === a ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {a === 'ALL' ? 'All Aims' : `Aim ${a}`}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((t) => (
            <article key={t.id} className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col gap-4">
              <div>
                <p className="text-xs text-slate-500">{LEARNING_AIMS[t.learningAim].title}</p>
                <h3 className="text-lg font-semibold text-slate-900 mt-1">{t.title}</h3>
              </div>

              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                {t.keyFacts.map((fact, idx) => (
                  <li key={idx}>{fact}</li>
                ))}
              </ul>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                <strong>Common mistake:</strong> {t.commonMistake}
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1 mt-auto">
                <p className="font-semibold text-emerald-900">Worked 2-mark answer</p>
                <p className="italic">{t.workedTwoMark.question}</p>
                <p className="pt-1">
                  <strong>Point (1):</strong> {t.workedTwoMark.point}
                </p>
                <p>
                  <strong>Reason (1):</strong> {t.workedTwoMark.reason}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Exam Skills: Command words & pacing */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Exam Skills — Command Words</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                <th className="py-2 pr-3 font-medium">Command Word</th>
                <th className="py-2 px-2 font-medium">Marks</th>
                <th className="py-2 px-2 font-medium">What You Must Do</th>
                <th className="py-2 pl-2 font-medium">Example</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {COMMAND_WORDS.map((cw) => (
                <tr key={cw.word}>
                  <td className="py-3 pr-3 font-semibold text-slate-900 whitespace-nowrap">{cw.word}</td>
                  <td className="py-3 px-2 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">{cw.typicalMarks}</td>
                  <td className="py-3 px-2 text-slate-700">{cw.whatYouMustDo}</td>
                  <td className="py-3 pl-2 text-xs text-slate-600">{cw.example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">How to Use the Hour</h2>
          <p className="text-sm text-slate-600">
            50 marks in 60 minutes equals <strong>1.2 minutes per mark</strong>. Follow this simple checkpoint plan:
          </p>
          <ol className="space-y-3 text-sm text-slate-800 divide-y divide-slate-100">
            <li className="pt-2 flex justify-between gap-2">
              <span>Q1–Q8 (tick boxes, 12m)</span>
              <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">12 min</span>
            </li>
            <li className="pt-2 flex justify-between gap-2">
              <span>Q9–Q12 (labels &amp; diagrams, 12m)</span>
              <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">14 min</span>
            </li>
            <li className="pt-2 flex justify-between gap-2">
              <span>Q13–Q14 (binary &amp; maths, 8m)</span>
              <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">10 min</span>
            </li>
            <li className="pt-2 flex justify-between gap-2">
              <span>Q15–Q17 (explain, 10m)</span>
              <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">11 min</span>
            </li>
            <li className="pt-2 flex justify-between gap-2">
              <span>Q18 (8-mark discussion)</span>
              <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">10 min</span>
            </li>
            <li className="pt-2 flex justify-between gap-2">
              <span>Final check of flagged Qs</span>
              <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">3 min</span>
            </li>
          </ol>
        </aside>
      </div>
    </section>
  );
}
