import { useEffect, useMemo, useRef, useState } from 'react';
import { AnswerValue, ExamAttempt, Paper, Question, QuestionMarkResult } from '../types/dojo';
import { ALL_PAPERS, buildMixedPaper, buildTopicQuestions, buildWeakAreaQuestions, getPaperById } from '../data/papers';
import { TOPICS, UNIT_META, getGradeFromBoundaries } from '../data/topics';
import { isAnswerBlank, isAnswerPartial, markQuestion } from '../utils/marking';
import { DiagramView } from './DiagramView';
import { OverlayColor, StudentTools } from './StudentTools';
import { ResultsView } from './ResultsView';
import { ArrowLeft, ArrowRight, Clock, EyeOff, Eye, Flag, HelpCircle, CheckCircle2, RotateCcw } from 'lucide-react';

const DRAFT_KEY = 'cadbury_unit2_exam_draft_v1';
const HISTORY_KEY = 'cadbury_unit2_attempt_history_v1';

interface SavedDraft {
  studentName: string;
  studentClass: string;
  paperId: string;
  paperLabel: string;
  mode: 'exam' | 'practice';
  extraTime: 0 | 25 | 50;
  questionIds: string[];
  questions: Question[];
  qIndex: number;
  answers: Record<string, AnswerValue>;
  firstTryMarks: Record<string, QuestionMarkResult>;
  flags: string[];
  helpUsed: string[];
  answerChanges: Record<string, number>;
  timePerQuestion: Record<string, number>;
  tabLeaves: number;
  reopens: number;
  secondsLeft: number;
  totalSecondsUsed: number;
  notepad: string;
}

export function ExamSimulator() {
  const [stage, setStage] = useState<'setup' | 'active' | 'results'>('setup');
  const [studentName, setStudentName] = useState(() => localStorage.getItem('cadbury_dojo_name') || '');
  const [studentClass, setStudentClass] = useState(() => localStorage.getItem('cadbury_dojo_class') || '12D-ICT');
  const [selectedSource, setSelectedSource] = useState<string>('A'); // A..E, 'mixed', 'topic:id', 'weak'
  const [mode, setMode] = useState<'exam' | 'practice'>('practice');
  const [extraTime, setExtraTime] = useState<0 | 25 | 50>(0);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [paperLabel, setPaperLabel] = useState('Paper A');
  const [paperId, setPaperId] = useState('A');
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [firstTryMarks, setFirstTryMarks] = useState<Record<string, QuestionMarkResult>>({});
  const [flags, setFlags] = useState<string[]>([]);
  const [helpUsed, setHelpUsed] = useState<string[]>([]);
  const [answerChanges, setAnswerChanges] = useState<Record<string, number>>({});
  const [timePerQuestion, setTimePerQuestion] = useState<Record<string, number>>({});
  const [tabLeaves, setTabLeaves] = useState(0);
  const [reopens, setReopens] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(3600);
  const [totalSecondsUsed, setTotalSecondsUsed] = useState(0);
  const [hideClock, setHideClock] = useState(false);
  const [showHelpPanel, setShowHelpPanel] = useState(false);
  const [improvingMode, setImprovingMode] = useState<Record<string, boolean>>({});
  const [latestFeedback, setLatestFeedback] = useState<QuestionMarkResult | null>(null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  const [overlay, setOverlay] = useState<OverlayColor>('white');
  const [zoom, setZoom] = useState(100);
  const [notepad, setNotepad] = useState('');
  const [savedDraftExists, setSavedDraftExists] = useState(false);
  const [history, setHistory] = useState<ExamAttempt[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [activeAttempt, setActiveAttempt] = useState<ExamAttempt | null>(null);
  const [setupError, setSetupError] = useState('');

  const qTickRef = useRef<string>('');

  // Check if draft exists on load
  useEffect(() => {
    try {
      if (localStorage.getItem(DRAFT_KEY)) setSavedDraftExists(true);
    } catch {
      // ignore
    }
  }, []);

  // Track page visibility leaves
  useEffect(() => {
    if (stage !== 'active') return;
    const onVis = () => {
      if (document.hidden) setTabLeaves((c) => c + 1);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [stage]);

  // Save draft automatically while active
  useEffect(() => {
    if (stage !== 'active' || questions.length === 0) return;
    const draft: SavedDraft = {
      studentName,
      studentClass,
      paperId,
      paperLabel,
      mode,
      extraTime,
      questionIds: questions.map((q) => q.id),
      questions,
      qIndex,
      answers,
      firstTryMarks,
      flags,
      helpUsed,
      answerChanges,
      timePerQuestion,
      tabLeaves,
      reopens,
      secondsLeft,
      totalSecondsUsed,
      notepad,
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore quota errors
    }
  }, [
    stage,
    studentName,
    studentClass,
    paperId,
    paperLabel,
    mode,
    extraTime,
    questions,
    qIndex,
    answers,
    firstTryMarks,
    flags,
    helpUsed,
    answerChanges,
    timePerQuestion,
    tabLeaves,
    reopens,
    secondsLeft,
    totalSecondsUsed,
    notepad,
  ]);

  const currentQuestion = questions[qIndex];
  qTickRef.current = currentQuestion?.id || '';

  // Timer loop
  useEffect(() => {
    if (stage !== 'active') return;
    const id = setInterval(() => {
      setTotalSecondsUsed((s) => s + 1);
      if (qTickRef.current) {
        setTimePerQuestion((prev) => ({
          ...prev,
          [qTickRef.current]: (prev[qTickRef.current] ?? 0) + 1,
        }));
      }
      if (mode === 'exam') {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(id);
            finishTestRef.current();
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [stage, mode]);

  // Weak topics computed from local history
  const savedWeakTopicIds = useMemo(() => {
    const counts: Record<string, { lost: number; max: number }> = {};
    for (const att of history) {
      for (const qid of att.questionIds) {
        const m = att.marks[qid];
        if (!m) continue;
        const q = ALL_PAPERS.flatMap((p) => p.questions).find((x) => x.id === qid);
        if (!q) continue;
        if (!counts[q.topicId]) counts[q.topicId] = { lost: 0, max: 0 };
        counts[q.topicId].max += m.max;
        counts[q.topicId].lost += m.max - (m.teacherMark ?? m.awarded);
      }
    }
    return Object.entries(counts)
      .filter(([, v]) => v.max >= 3 && (v.max - v.lost) / v.max < 0.7)
      .sort((a, b) => b[1].lost - a[1].lost)
      .map(([k]) => k);
  }, [history]);

  const startSession = (overrideSource?: string) => {
    const src = overrideSource ?? selectedSource;
    const cleanName = studentName.trim();
    if (!cleanName) {
      setSetupError('Please enter your name or student number before starting.');
      return;
    }
    setSetupError('');
    localStorage.setItem('cadbury_dojo_name', cleanName);
    localStorage.setItem('cadbury_dojo_class', studentClass.trim() || 'General');

    let qList: Question[] = [];
    let label = '';
    let pid = 'A';
    let baseDuration = 60;

    if (src === 'mixed') {
      qList = buildMixedPaper();
      label = 'Mixed Paper (A–E)';
      pid = 'MIX';
    } else if (src === 'weak') {
      qList = buildWeakAreaQuestions(savedWeakTopicIds);
      label = 'Practise My Weak Areas';
      pid = 'WEAK';
      baseDuration = Math.max(15, Math.round(qList.reduce((s, q) => s + q.marks, 0) * 1.2));
    } else if (src.startsWith('topic:')) {
      const tid = src.replace('topic:', '');
      const t = TOPICS.find((x) => x.id === tid);
      qList = buildTopicQuestions(tid);
      label = `Topic: ${t?.shortTitle || tid}`;
      pid = `T-${tid}`;
      baseDuration = Math.max(15, Math.round(qList.reduce((s, q) => s + q.marks, 0) * 1.2));
    } else {
      const p: Paper | undefined = getPaperById(src);
      if (p) {
        qList = p.questions;
        label = `Paper ${p.id}`;
        pid = p.id;
        baseDuration = p.durationMinutes;
      }
    }

    setQuestions(qList);
    setPaperLabel(label);
    setPaperId(pid);
    setQIndex(0);
    setAnswers({});
    setFirstTryMarks({});
    setFlags([]);
    setHelpUsed([]);
    setAnswerChanges({});
    setTimePerQuestion({});
    setTabLeaves(0);
    setReopens(0);
    setTotalSecondsUsed(0);
    setSecondsLeft(Math.round(baseDuration * 60 * (1 + extraTime / 100)));
    setShowHelpPanel(false);
    setLatestFeedback(null);
    setImprovingMode({});
    setShowSubmitConfirm(false);
    setStage('active');
    setSavedDraftExists(false);
  };

  const resumeDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as SavedDraft;
      setStudentName(d.studentName);
      setStudentClass(d.studentClass);
      setPaperId(d.paperId);
      setPaperLabel(d.paperLabel);
      setMode(d.mode);
      setExtraTime(d.extraTime);
      setQuestions(d.questions);
      setQIndex(d.qIndex);
      setAnswers(d.answers);
      setFirstTryMarks(d.firstTryMarks || {});
      setFlags(d.flags || []);
      setHelpUsed(d.helpUsed || []);
      setAnswerChanges(d.answerChanges || {});
      setTimePerQuestion(d.timePerQuestion || {});
      setTabLeaves(d.tabLeaves || 0);
      setReopens((d.reopens || 0) + 1);
      setSecondsLeft(d.secondsLeft || 3600);
      setTotalSecondsUsed(d.totalSecondsUsed || 0);
      setNotepad(d.notepad || '');
      setStage('active');
    } catch {
      setSetupError('Could not restore the saved draft.');
    }
  };

  const setAnswerFor = (qid: string, next: AnswerValue) => {
    setAnswers((prev) => {
      if (prev[qid] !== undefined) {
        setAnswerChanges((c) => ({ ...c, [qid]: (c[qid] ?? 0) + 1 }));
      }
      return { ...prev, [qid]: next };
    });
  };

  const handleCheckPractice = () => {
    if (!currentQuestion) return;
    const ans = answers[currentQuestion.id];
    const result = markQuestion(currentQuestion, ans);
    setLatestFeedback(result);
    // First try ALWAYS counts in practice mode
    if (!firstTryMarks[currentQuestion.id]) {
      setFirstTryMarks((prev) => ({ ...prev, [currentQuestion.id]: result }));
    }
  };

  const finishTest = () => {
    const marksMap: Record<string, QuestionMarkResult> = {};
    let totalAwarded = 0;
    let totalMax = 0;
    for (const q of questions) {
      const ans = answers[q.id];
      // Practice mode skips do not count against score
      if (mode === 'practice' && isAnswerBlank(ans) && !firstTryMarks[q.id]) {
        continue;
      }
      const res = mode === 'practice' && firstTryMarks[q.id] ? firstTryMarks[q.id] : markQuestion(q, ans);
      marksMap[q.id] = res;
      totalAwarded += res.awarded;
      totalMax += q.marks;
    }

    const paperObj = getPaperById(paperId);
    const grade = getGradeFromBoundaries(totalAwarded, totalMax, paperObj?.gradeBoundaries);

    const attempt: ExamAttempt = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      studentName: studentName.trim() || 'Student',
      studentClass: studentClass.trim() || 'General',
      mode,
      paperLabel,
      paperId,
      extraTimePercent: extraTime,
      submittedAt: new Date().toISOString(),
      questionIds: questions.map((q) => q.id),
      answers,
      marks: marksMap,
      totalAwarded,
      totalMax,
      grade,
      telemetry: {
        totalSecondsUsed,
        timePerQuestion,
        answerChanges,
        flags,
        helpUsed,
        tabLeaves,
        reopens,
      },
    };

    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }

    const nextHist = [attempt, ...history].slice(0, 30);
    setHistory(nextHist);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHist));

    // Persist to Teacher server API (best effort, works offline too)
    fetch('/api/attempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(attempt),
    }).catch(() => {});

    setActiveAttempt(attempt);
    setStage('results');
    setShowSubmitConfirm(false);
  };

  const finishTestRef = useRef(finishTest);
  finishTestRef.current = finishTest;

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const r = secs % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  };

  // Determine active support tier for scaffolding fading
  const activeSupportTier = useMemo(() => {
    const p = getPaperById(paperId);
    if (p) return p.supportTier;
    return 'medium';
  }, [paperId]);

  if (stage === 'results' && activeAttempt) {
    return (
      <ResultsView
        attempt={activeAttempt}
        questions={questions}
        previousAttempts={history}
        onStartWeakAreas={(ids) => {
          setMode('practice');
          setSelectedSource('weak');
          // Start immediately with weak topic list
          const qs = buildWeakAreaQuestions(ids);
          setQuestions(qs);
          setPaperLabel('Practise My Weak Areas');
          setPaperId('WEAK');
          setQIndex(0);
          setAnswers({});
          setFirstTryMarks({});
          setFlags([]);
          setHelpUsed([]);
          setLatestFeedback(null);
          setStage('active');
        }}
        onBackHome={() => {
          setStage('setup');
          setActiveAttempt(null);
        }}
        onUpdateStudentResponse={(resp) => {
          const updated = { ...activeAttempt, studentResponse: resp };
          setActiveAttempt(updated);
          fetch(`/api/attempts/${updated.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentResponse: resp }),
          }).catch(() => {});
        }}
      />
    );
  }

  if (stage === 'setup') {
    return (
      <section className="space-y-6">
        {savedDraftExists && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-amber-900">Unfinished paper found</p>
              <p className="text-xs text-amber-800">Your previous answers were saved automatically. You can pick up where you left off.</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={resumeDraft}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                Continue Saved Test
              </button>
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem(DRAFT_KEY);
                  setSavedDraftExists(false);
                }}
                className="px-3 py-2 rounded-lg border border-amber-300 text-sm text-amber-900 hover:bg-amber-100"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs text-slate-500">BTEC Level 1/2 ICT · Unit 2 Technology Systems (Issue 7)</p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">Exam &amp; Practice Simulator</h2>
            <p className="text-sm text-slate-600 mt-1 max-w-[66ch]">
              Notice: we record your name or student number, class, answers, time per question, flags, help used, tab leaves and reopens so your teacher can support your revision.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="sim-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Name or Student Number
              </label>
              <input
                id="sim-name"
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g. Aisha Khan"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="sim-class" className="block text-xs font-semibold text-slate-700 mb-1">
                Class / Group
              </label>
              <input
                id="sim-class"
                type="text"
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                placeholder="e.g. 12D-ICT"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="sim-mode" className="block text-xs font-semibold text-slate-700 mb-1">
                Mode
              </label>
              <select
                id="sim-mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as 'exam' | 'practice')}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white"
              >
                <option value="practice">Practice (feedback, Help &amp; Improve)</option>
                <option value="exam">Exam (timer, marks at end only)</option>
              </select>
            </div>
            <div>
              <label htmlFor="sim-extra" className="block text-xs font-semibold text-slate-700 mb-1">
                Extra Time Access Arrangement
              </label>
              <select
                id="sim-extra"
                value={extraTime}
                onChange={(e) => setExtraTime(Number(e.target.value) as 0 | 25 | 50)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white"
              >
                <option value={0}>0% — Standard (60 min)</option>
                <option value={25}>25% — Extended (75 min)</option>
                <option value={50}>50% — Extended (90 min)</option>
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">Choose a Paper, Mixed Test or Topic</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {ALL_PAPERS.map((p) => {
                const active = selectedSource === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedSource(p.id)}
                    className={`text-left p-4 rounded-xl border transition-colors ${
                      active ? 'border-sky-700 bg-sky-50' : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs text-slate-500">
                      Paper {p.id} · {p.totalMarks} marks · {p.supportTier === 'full' ? 'Full support' : p.supportTier === 'medium' ? 'Medium support' : 'Light support'}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900 mt-1">{p.title.replace(/^Paper [A-E] — /, '')}</h3>
                    <p className="text-xs text-slate-600 mt-1">{p.focusAreas}</p>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setSelectedSource('mixed')}
                className={`text-left p-4 rounded-xl border transition-colors ${
                  selectedSource === 'mixed' ? 'border-sky-700 bg-sky-50' : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <p className="text-xs text-slate-500">Mixed Blueprint · 50 marks</p>
                <h3 className="text-sm font-semibold text-slate-900 mt-1">Mixed Paper (A–E)</h3>
                <p className="text-xs text-slate-600 mt-1">18 questions sampled evenly across all five papers.</p>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 items-center">
              <span className="text-xs text-slate-500 mr-1">Practise by topic:</span>
              {TOPICS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedSource(`topic:${t.id}`)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    selectedSource === `topic:${t.id}`
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {t.shortTitle}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSelectedSource('weak')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  selectedSource === 'weak'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                Practise my weak areas (up to 10 Qs)
              </button>
            </div>
          </div>

          {setupError && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2">
              {setupError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => startSession()}
              className="px-6 py-3 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 whitespace-nowrap"
            >
              Start {mode === 'exam' ? 'Timed Exam' : 'Practice Session'}
            </button>
            <span className="text-xs text-slate-500">
              All answers save automatically so you can resume anytime.
            </span>
          </div>
        </div>
      </section>
    );
  }

  // ACTIVE EXAM / PRACTICE VIEW
  if (!currentQuestion) return null;
  const ans = answers[currentQuestion.id];
  const isFlagged = flags.includes(currentQuestion.id);
  const firstTry = firstTryMarks[currentQuestion.id];
  const isImproving = Boolean(improvingMode[currentQuestion.id]);
  const readAloudText = `${currentQuestion.scenario ? currentQuestion.scenario + '. ' : ''}${currentQuestion.stem}`;

  const renderInputArea = () => {
    if (currentQuestion.type === 'mcq-single' || currentQuestion.type === 'mcq-multi') {
      const maxPick = currentQuestion.type === 'mcq-single' ? 1 : (currentQuestion.selectCount ?? 2);
      const selected = ans?.kind === 'options' ? ans.selected : [];
      return (
        <div className="space-y-2.5" role="group" aria-label="Answer choices">
          <p className="text-xs text-slate-500">
            {maxPick === 1 ? 'Choose ONE answer:' : `Choose ${maxPick} answers (${selected.length}/${maxPick} selected):`}
          </p>
          {(currentQuestion.options || []).map((opt) => {
            const isSel = selected.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  if (maxPick === 1) {
                    setAnswerFor(currentQuestion.id, { kind: 'options', selected: [opt.id] });
                  } else {
                    const next = isSel
                      ? selected.filter((x) => x !== opt.id)
                      : selected.length < maxPick
                        ? [...selected, opt.id]
                        : selected;
                    setAnswerFor(currentQuestion.id, { kind: 'options', selected: next });
                  }
                }}
                aria-pressed={isSel}
                className={`w-full text-left p-4 rounded-xl border-2 transition-colors flex items-start gap-3 min-h-[52px] ${
                  isSel
                    ? 'border-sky-700 bg-sky-50 text-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-300 text-slate-800'
                }`}
              >
                <span className={`font-mono font-bold text-sm uppercase mt-0.5 ${isSel ? 'text-sky-800' : 'text-slate-500'}`}>
                  {opt.id}.
                </span>
                <span className="text-sm sm:text-base leading-snug">{opt.text}</span>
              </button>
            );
          })}
        </div>
      );
    }

    if (currentQuestion.type === 'label-match') {
      const mapping = ans?.kind === 'labels' ? ans.mapping : {};
      const pool = currentQuestion.wordBank || [];
      return (
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs font-semibold text-slate-600 mb-2">Available labels (choose from the dropdowns below):</p>
            <div className="flex flex-wrap gap-2">
              {pool.map((lbl) => (
                <span key={lbl} className="text-xs bg-white border border-slate-300 rounded px-2.5 py-1 text-slate-700">
                  {lbl}
                </span>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            {(currentQuestion.slots || []).map((slot) => (
              <div key={slot.id} className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center p-3 rounded-lg border border-slate-200 bg-white">
                <span className="text-sm font-semibold text-slate-800">{slot.prompt}</span>
                <select
                  aria-label={`Select label for ${slot.prompt}`}
                  value={mapping[slot.id] || ''}
                  onChange={(e) => {
                    setAnswerFor(currentQuestion.id, {
                      kind: 'labels',
                      mapping: { ...mapping, [slot.id]: e.target.value },
                    });
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white"
                >
                  <option value="">Choose a label…</option>
                  {pool.map((lbl) => (
                    <option key={lbl} value={lbl}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (currentQuestion.type === 'hotspot') {
      const selected = ans?.kind === 'hotspots' ? ans.selected : [];
      return (
        <div className="space-y-2">
          <p className="text-xs text-slate-600">
            Click directly on the diagram above — or select the part below (keyboard friendly):
          </p>
          <div className="flex flex-wrap gap-2">
            {(currentQuestion.hotspots || []).map((h) => {
              const isSel = selected.includes(h.id);
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setAnswerFor(currentQuestion.id, { kind: 'hotspots', selected: [h.id] })}
                  aria-pressed={isSel}
                  className={`px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors ${
                    isSel ? 'border-sky-700 bg-sky-50 text-sky-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {h.label}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    const txtObj = ans?.kind === 'text' ? ans : { kind: 'text' as const, text: '' };

    if (currentQuestion.type === 'explain' && activeSupportTier !== 'light') {
      const pairs = currentQuestion.expectedPairs ?? 1;
      return (
        <div className="space-y-4">
          {activeSupportTier === 'full' && currentQuestion.scaffoldWordBank && (
            <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-950">
              <strong>Word bank:</strong> {currentQuestion.scaffoldWordBank.join(' · ')}
            </div>
          )}
          {currentQuestion.sentenceStarter && (
            <p className="text-xs italic text-slate-600">Sentence starter: {currentQuestion.sentenceStarter}</p>
          )}
          {[1, 2].slice(0, pairs).map((n) => (
            <div key={n} className="space-y-2 p-4 rounded-xl border border-slate-200 bg-white">
              <label className="block text-xs font-semibold text-slate-700">
                Point {pairs > 1 ? n : ''} (1 mark)
              </label>
              <input
                type="text"
                value={n === 1 ? txtObj.pointText || '' : txtObj.point2Text || ''}
                onChange={(e) =>
                  setAnswerFor(currentQuestion.id, {
                    ...txtObj,
                    [n === 1 ? 'pointText' : 'point2Text']: e.target.value,
                  })
                }
                placeholder="State one clear feature, action or advantage..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
              <label className="block text-xs font-semibold text-slate-700 pt-1">
                Linked Reason {pairs > 1 ? n : ''} — use &ldquo;because / so / which means&rdquo; (1 mark)
              </label>
              <input
                type="text"
                value={n === 1 ? txtObj.reasonText || '' : txtObj.reason2Text || ''}
                onChange={(e) =>
                  setAnswerFor(currentQuestion.id, {
                    ...txtObj,
                    [n === 1 ? 'reasonText' : 'reason2Text']: e.target.value,
                  })
                }
                placeholder="Because / so that..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {activeSupportTier === 'full' && currentQuestion.scaffoldWordBank && (
          <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-950">
            <strong>Word bank:</strong> {currentQuestion.scaffoldWordBank.join(' · ')}
          </div>
        )}
        {activeSupportTier !== 'light' && currentQuestion.sentenceStarter && (
          <p className="text-xs italic text-slate-600">Starter: {currentQuestion.sentenceStarter}</p>
        )}
        {currentQuestion.type === 'extended-8' && (
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
            <p className="font-semibold text-slate-800">Q18 Checklist for Level 3 (7–8 marks):</p>
            <p>1. Advantages linked to the scenario · 2. Disadvantages linked to the scenario · 3. Use &ldquo;because/so&rdquo; · 4. Finish with a clear recommendation.</p>
          </div>
        )}
        <textarea
          value={txtObj.text || ''}
          onChange={(e) => setAnswerFor(currentQuestion.id, { ...txtObj, text: e.target.value })}
          placeholder="Type your answer in plain English..."
          className={`w-full rounded-xl border border-slate-300 p-3.5 text-sm sm:text-base text-slate-900 bg-white ${
            currentQuestion.type === 'extended-8' ? 'min-h-[210px]' : 'min-h-[110px]'
          }`}
        />
        {currentQuestion.type === 'extended-8' && (
          <p className="text-xs text-slate-500 tabular-nums">
            Word count: {(txtObj.text || '').trim() ? (txtObj.text || '').trim().split(/\s+/).length : 0}
          </p>
        )}
      </div>
    );
  };

  return (
    <section className={`space-y-4 sen-overlay-${overlay}`}>
      {/* Header status strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-slate-900">
            {paperLabel} <span className="text-slate-400 font-normal">·</span>{' '}
            <span className="tabular-nums">Question {qIndex + 1} of {questions.length}</span>{' '}
            <span className="text-slate-400 font-normal">·</span>{' '}
            <span>{mode === 'exam' ? 'Exam Mode' : 'Practice Mode'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'exam' && (
              <>
                {!hideClock && (
                  <span
                    className={`font-mono text-sm font-bold px-3 py-1.5 rounded-lg border tabular-nums flex items-center gap-1.5 ${
                      secondsLeft <= 300
                        ? 'bg-red-50 border-red-300 text-red-800'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    <Clock className="w-4 h-4" />
                    {formatClock(secondsLeft)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setHideClock(!hideClock)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                >
                  {hideClock ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {hideClock ? 'Show clock' : 'Hide clock'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setFlags((prev) =>
                  prev.includes(currentQuestion.id)
                    ? prev.filter((x) => x !== currentQuestion.id)
                    : [...prev, currentQuestion.id]
                );
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 ${
                isFlagged
                  ? 'bg-amber-50 border-amber-400 text-amber-900'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              {isFlagged ? 'Flagged' : 'Flag'}
            </button>
            <button
              type="button"
              onClick={() => setShowSubmitConfirm(true)}
              className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              Finish Test
            </button>
          </div>
        </div>

        {/* Question palette */}
        <div className="flex flex-wrap gap-1.5" role="navigation" aria-label="Question navigator">
          {questions.map((q, idx) => {
            const qAns = answers[q.id];
            const blank = isAnswerBlank(qAns);
            const partial = isAnswerPartial(q, qAns);
            const flagged = flags.includes(q.id);
            const active = idx === qIndex;
            let cls = 'bg-white border-slate-300 text-slate-700';
            if (active) cls = 'bg-slate-900 border-slate-900 text-white';
            else if (partial) cls = 'bg-amber-50 border-amber-400 text-amber-900';
            else if (!blank) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setQIndex(idx);
                  setShowHelpPanel(false);
                  setLatestFeedback(null);
                }}
                aria-label={`Question ${q.number}${flagged ? ' flagged' : partial ? ' partly answered' : !blank ? ' answered' : ' blank'}`}
                className={`min-w-[36px] h-9 px-2 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${cls}`}
              >
                {q.number}
                {flagged ? '*' : ''}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-500">
          Green = answered · Amber = partly answered · White = blank · * = flagged
        </p>
      </div>

      {/* Inline Finish confirmation (no window.confirm!) */}
      {showSubmitConfirm && (
        <div className="bg-sky-50 border border-sky-300 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-sky-950">
            Ready to submit? Blank answers score 0 in Exam mode. Skipped questions are excluded in Practice mode.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={finishTest}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              Submit &amp; View Results
            </button>
            <button
              type="button"
              onClick={() => setShowSubmitConfirm(false)}
              className="px-3 py-2 rounded-lg border border-sky-300 text-sm text-sky-900 hover:bg-sky-100"
            >
              Keep Working
            </button>
          </div>
        </div>
      )}

      {/* Accessibility & Student Tools */}
      <StudentTools
        overlay={overlay}
        onOverlayChange={setOverlay}
        zoom={zoom}
        onZoomChange={setZoom}
        readAloudText={readAloudText}
        notepad={notepad}
        onNotepadChange={setNotepad}
      />

      {/* Main reading area */}
      <article
        className="reading-area rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5"
        style={{ fontSize: `${zoom}%` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 border-b border-slate-200 pb-3">
          <span>
            <strong className="text-slate-900">{currentQuestion.commandWord}</strong> · Learning Aim {currentQuestion.learningAim}
          </span>
          <span className="font-mono font-bold text-slate-900 tabular-nums">
            {currentQuestion.marks} mark{currentQuestion.marks > 1 ? 's' : ''}
          </span>
        </div>

        {currentQuestion.scenario && (
          <p className="text-sm sm:text-base italic bg-black/[0.03] rounded-lg px-4 py-3 leading-relaxed">
            {currentQuestion.scenario}
          </p>
        )}

        <h2 className="text-lg sm:text-2xl font-semibold leading-snug">{currentQuestion.stem}</h2>

        <DiagramView
          question={currentQuestion}
          selectedHotspots={ans?.kind === 'hotspots' ? ans.selected : []}
          onToggleHotspot={(zoneId) => setAnswerFor(currentQuestion.id, { kind: 'hotspots', selected: [zoneId] })}
          revealCorrect={mode === 'practice' && Boolean(latestFeedback)}
        />

        {renderInputArea()}

        {/* Practice Mode Controls: Help + Check + Improve my answer */}
        {mode === 'practice' && (
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowHelpPanel(!showHelpPanel);
                  if (!helpUsed.includes(currentQuestion.id)) {
                    setHelpUsed((prev) => [...prev, currentQuestion.id]);
                  }
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 flex items-center gap-1.5"
              >
                <HelpCircle className="w-4 h-4 text-sky-700" />
                Help / Hint
              </button>
              <button
                type="button"
                onClick={handleCheckPractice}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isImproving ? 'Re-check Improved Answer' : 'Check Answer'}
              </button>
              {firstTry && !isImproving && firstTry.awarded < currentQuestion.marks && (
                <button
                  type="button"
                  onClick={() => setImprovingMode((prev) => ({ ...prev, [currentQuestion.id]: true }))}
                  className="px-4 py-2 rounded-lg border border-emerald-600 text-emerald-800 bg-emerald-50 text-sm font-semibold hover:bg-emerald-100 flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  Improve my answer
                </button>
              )}
            </div>

            {showHelpPanel && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-950 space-y-1">
                <p><strong>Hint:</strong> {currentQuestion.hint}</p>
                <p><strong>Exam tip:</strong> {currentQuestion.tip}</p>
              </div>
            )}

            {latestFeedback && (
              <div
                className={`p-4 rounded-xl border text-sm space-y-1.5 ${
                  latestFeedback.awarded === latestFeedback.max
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-sky-50 border-sky-200 text-slate-900'
                }`}
              >
                <p className="font-semibold">
                  {latestFeedback.awarded}/{latestFeedback.max} marks
                  {latestFeedback.isEstimate ? ' (estimate — teacher checks)' : ''}
                  {firstTry && isImproving ? ` · First try counted: ${firstTry.awarded}/${firstTry.max}` : ''}
                </p>
                <p>{latestFeedback.feedback}</p>
                {latestFeedback.breakdown.map((b, i) => (
                  <p key={i} className="text-xs opacity-90">{b}</p>
                ))}
                <p className="text-xs pt-1 border-t border-black/10">
                  <strong>Model answer:</strong> {currentQuestion.modelAnswer}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Prev / Next Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            disabled={qIndex === 0}
            onClick={() => {
              setQIndex((i) => Math.max(0, i - 1));
              setShowHelpPanel(false);
              setLatestFeedback(null);
            }}
            className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>

          {qIndex < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                setQIndex((i) => Math.min(questions.length - 1, i + 1));
                setShowHelpPanel(false);
                setLatestFeedback(null);
              }}
              className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 flex items-center gap-1.5"
            >
              Next Question
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowSubmitConfirm(true)}
              className="px-5 py-2.5 rounded-lg cadbury-gradient-horizontal text-white text-sm font-semibold hover:opacity-95"
            >
              Finish &amp; View Results
            </button>
          )}
        </div>
      </article>
    </section>
  );
}
