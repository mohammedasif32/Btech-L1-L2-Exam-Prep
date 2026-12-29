import { useState } from 'react';
import { CadburyLogoLockup } from './components/BrandMark';
import { DojoHub } from './components/DojoHub';
import { ExamSimulator } from './components/ExamSimulator';
import { LearnHub } from './components/LearnHub';
import { ExportsHub } from './components/ExportsHub';
import { TeacherArea } from './components/TeacherArea';
import { UNIT_META } from './data/topics';

type ViewId = 'dojo' | 'exam' | 'learn' | 'exports' | 'teacher';

const NAV_ITEMS: { id: ViewId; label: string }[] = [
  { id: 'dojo', label: 'Dojo' },
  { id: 'exam', label: 'Exam' },
  { id: 'learn', label: 'Learn' },
  { id: 'exports', label: 'Exports' },
  { id: 'teacher', label: 'Teacher' },
];

export default function App() {
  const [view, setView] = useState<ViewId>('dojo');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = (id: ViewId) => {
    setView(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f7f9] text-[#182026]">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('dojo')}
            className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Cadbury Digital Dojo
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  view === item.id
                    ? 'text-slate-900 border-sky-600 font-semibold'
                    : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate(view === 'dojo' ? 'exam' : 'dojo')}
              className="hidden sm:inline-flex px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {view === 'dojo' ? 'Start Exam' : 'Join Room'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 whitespace-nowrap"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-slate-200 bg-white px-4 py-2 flex flex-wrap gap-2" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${
                  view === item.id ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Official Cadbury Gradient Hero on Dojo Landing View */}
      {view === 'dojo' && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 no-print">
          <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-slate-200 bg-white items-stretch">
            <div className="lg:col-span-7 cadbury-gradient p-6 sm:p-10 flex flex-col justify-between gap-6">
              <CadburyLogoLockup />
              <div className="space-y-3">
                <h1 className="text-3xl sm:text-4xl font-semibold text-white leading-tight tracking-tight max-w-xl">
                  Unit 2 Technology Systems — Multiplayer Dojo &amp; Mock Exams
                </h1>
                <p className="text-white/95 text-sm sm:text-base max-w-[54ch] leading-relaxed">
                  Plain-English revision games, SEN-friendly mock exams, instant point-and-reason feedback, and printable A4 papers built for our Digital Department learners.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('exam')}
                    className="px-5 py-2.5 rounded-lg bg-white text-slate-900 text-sm font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap"
                  >
                    Open Exam Simulator
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('learn')}
                    className="px-5 py-2.5 rounded-lg border border-white/80 text-white text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap"
                  >
                    Revise Key Facts
                  </button>
                </div>
              </div>
              <p className="text-xs text-white/90">{UNIT_META.disclaimer}</p>
            </div>

            <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-slate-200">
              <img
                src="/src/assets/images/dojo_hero_banner_1798553470869.jpg"
                alt="Students collaborating in a modern UK sixth form digital technology lab"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            </div>
          </div>

          {/* Full-width 4-stat summary strip below hero */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
            <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
              <p className="text-xs text-slate-500">Mock Papers</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">5 (A–E)</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
              <p className="text-xs text-slate-500">Original Questions</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">90</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
              <p className="text-xs text-slate-500">Live Dojo Games</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">4 Modes</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
              <p className="text-xs text-slate-500">Specification Target</p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-0.5">Issue 7</p>
            </div>
          </div>
        </div>
      )}

      {/* Compact section banner for secondary views */}
      {view !== 'dojo' && (
        <div className="cadbury-gradient text-white no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-white/90">
                Cadbury Sixth Form College · Young People&apos;s Academy · Digital Department
              </p>
              <h1 className="text-2xl font-semibold mt-0.5">
                {view === 'exam' && 'Exam & Practice Simulator'}
                {view === 'learn' && 'Learn Hub & Binary Lab'}
                {view === 'exports' && 'Teams HTML & Printable Mock PDFs'}
                {view === 'teacher' && 'Teacher Area & Calibration'}
              </h1>
            </div>
            <p className="text-xs text-white/90 max-w-xs">{UNIT_META.disclaimer}</p>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {view === 'dojo' && <DojoHub />}
        {view === 'exam' && <ExamSimulator />}
        {view === 'learn' && <LearnHub />}
        {view === 'exports' && <ExportsHub />}
        {view === 'teacher' && <TeacherArea />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-5 px-4 sm:px-6 no-print">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            Cadbury Sixth Form College · Young People&apos;s Academy · Digital Department · {UNIT_META.affiliation}
          </p>
          <p>{UNIT_META.disclaimer}</p>
        </div>
      </footer>
    </div>
  );
}
