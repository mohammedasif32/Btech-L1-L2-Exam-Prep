import { ALL_PAPERS } from '../data/papers';
import { downloadStudentPaperPDF, downloadTeacherMarkSchemePDF } from '../utils/pdfExport';
import { downloadStandaloneHtmlSimulator } from '../utils/standaloneHtmlExport';
import { FileDown, FileCode2, ShieldCheck } from 'lucide-react';

export function ExportsHub() {
  return (
    <section className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Offline HTML Simulator */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs text-slate-500">Stage 2 Delivery · Microsoft Teams Ready</p>
            <h2 className="text-2xl font-semibold text-slate-900">Self-Contained HTML Exam Simulator</h2>
            <p className="text-sm text-slate-600 leading-relaxed max-w-[60ch]">
              Downloads as one single <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">.html</span> file with CSS, JavaScript and all five papers built in. Opens directly from Microsoft Teams Files in Edge or Chrome—with no pop-up alert, confirm or prompt dialogs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={downloadStandaloneHtmlSimulator}
              className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 flex items-center gap-2 whitespace-nowrap"
            >
              <FileCode2 className="w-4 h-4" />
              Download Teams HTML Simulator
            </button>
            <span className="text-xs text-slate-500">Saves answers offline &amp; exports Result Codes</span>
          </div>
        </div>

        {/* Teacher Mark Scheme PDF */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs text-slate-500">Stage 4 Delivery · Confidential Teacher Copy</p>
            <h2 className="text-xl font-semibold text-slate-900">Complete Mark Scheme PDF (A–E)</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Separate A4 PDF containing answers, common errors, grade boundaries, Level 1–3 descriptors, Level 3 example essays and faded-support guidance for every paper.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadTeacherMarkSchemePDF}
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg cadbury-gradient-horizontal text-white text-sm font-semibold hover:opacity-95 flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4" />
            Download Teacher Mark Scheme PDF
          </button>
        </div>
      </div>

      {/* Student Printable A4 PDFs */}
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Printable Mock Exam PDFs (Student Copies)</h2>
          <p className="text-sm text-slate-600 mt-1">
            Zero answers inside student papers. Each A4 PDF includes a branded cover, &ldquo;Learn it first&rdquo;, command-word guide, specific hints, Q18 planning table, and a final review page—with faded support across A&amp;B → C&amp;D → E.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ALL_PAPERS.map((p) => (
            <article key={p.id} className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  Paper {p.id} · {p.totalMarks} marks · {p.durationMinutes} min
                </p>
                <h3 className="text-base font-semibold text-slate-900 mt-1">
                  {p.title.replace(/^Paper [A-E] — /, '')}
                </h3>
                <p className="text-xs text-slate-600 mt-1.5">{p.supportDescription}</p>
              </div>
              <p className="text-xs text-slate-500 mt-auto">
                Grade boundaries: D2 {p.gradeBoundaries.D2}+ · M2 {p.gradeBoundaries.M2}+ · P2 {p.gradeBoundaries.P2}+ · L1 {p.gradeBoundaries.L1}+
              </p>
              <button
                type="button"
                onClick={() => downloadStudentPaperPDF(p)}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm font-semibold hover:bg-slate-50 flex items-center justify-center gap-2"
              >
                <FileDown className="w-4 h-4 text-sky-700" />
                Download Paper {p.id} PDF
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
