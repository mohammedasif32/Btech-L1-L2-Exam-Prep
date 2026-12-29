import { Question } from '../types/dojo';

interface DiagramViewProps {
  question: Question;
  selectedHotspots?: string[];
  onToggleHotspot?: (zoneId: string) => void;
  revealCorrect?: boolean;
  readOnly?: boolean;
}

export function DiagramView({
  question,
  selectedHotspots = [],
  onToggleHotspot,
  revealCorrect = false,
  readOnly = false,
}: DiagramViewProps) {
  const { diagram, diagramTitle, diagramData, hotspots, correctHotspots = [] } = question;
  if (!diagram || diagram === 'none') return null;

  const isClickable = question.type === 'hotspot' && !readOnly && !!onToggleHotspot;

  const renderHotspotOverlay = () => {
    if (!hotspots || hotspots.length === 0) return null;
    return (
      <div className="absolute inset-0">
        {hotspots.map((z) => {
          const isSelected = selectedHotspots.includes(z.id);
          const isRight = revealCorrect && correctHotspots.includes(z.id);
          const isWrong = revealCorrect && isSelected && !correctHotspots.includes(z.id);
          let classes = 'border-2 border-dashed border-sky-700/40 bg-transparent hover:bg-sky-500/15';
          if (isRight) classes = 'border-2 border-emerald-700 bg-emerald-500/20';
          else if (isWrong) classes = 'border-2 border-red-700 bg-red-500/20';
          else if (isSelected) classes = 'border-2 border-sky-700 bg-sky-500/20 ring-2 ring-sky-500/40';

          return (
            <button
              key={z.id}
              type="button"
              disabled={!isClickable}
              onClick={() => isClickable && onToggleHotspot?.(z.id)}
              aria-label={`Select diagram area: ${z.label}`}
              aria-pressed={isSelected}
              style={{ left: `${z.x}%`, top: `${z.y}%`, width: `${z.w}%`, height: `${z.h}%` }}
              className={`absolute rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
                isClickable ? 'cursor-pointer' : 'cursor-default'
              } ${classes}`}
            >
              {(isSelected || isRight || isWrong) && (
                <span
                  className={`absolute -top-2.5 right-1 px-1.5 py-0.5 text-[10px] font-semibold rounded text-white ${
                    isRight ? 'bg-emerald-700' : isWrong ? 'bg-red-700' : 'bg-sky-700'
                  }`}
                >
                  {isRight ? 'Correct' : isWrong ? 'Try again' : 'Selected'}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <figure className="rounded-xl border border-slate-200 bg-white overflow-hidden my-4">
      {diagramTitle && (
        <figcaption className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700 flex items-center justify-between">
          <span>{diagramTitle}</span>
          {isClickable && <span className="text-sky-700 font-medium">Click the diagram part</span>}
        </figcaption>
      )}
      <div className="p-4">
        {diagram === 'cpu' && (
          <div className="relative mx-auto max-w-xl aspect-[16/9] rounded-lg border-2 border-slate-800 bg-slate-50 overflow-hidden">
            <svg viewBox="0 0 600 338" className="w-full h-full" role="img" aria-label="CPU internal architecture diagram">
              <rect x="20" y="20" width="560" height="298" rx="12" fill="#f8fafc" stroke="#334155" strokeWidth="2.5" />
              <text x="300" y="46" textAnchor="middle" fill="#0f172a" fontSize="14" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
                Central Processing Unit (CPU)
              </text>
              {/* CU */}
              <rect x="48" y="64" width="228" height="90" rx="10" fill="#e0f2fe" stroke="#0369a1" strokeWidth="2" />
              <text x="162" y="102" textAnchor="middle" fill="#0c4a6e" fontSize="15" fontWeight="700">Control Unit (CU)</text>
              <text x="162" y="124" textAnchor="middle" fill="#075985" fontSize="11">Directs signals &amp; timing</text>
              {/* ALU */}
              <rect x="324" y="64" width="228" height="90" rx="10" fill="#dcfce7" stroke="#15803d" strokeWidth="2" />
              <text x="438" y="102" textAnchor="middle" fill="#14532d" fontSize="15" fontWeight="700">ALU</text>
              <text x="438" y="124" textAnchor="middle" fill="#166534" fontSize="11">Maths (+, −) &amp; Logic (&gt;, &lt;, =)</text>
              {/* Arrows */}
              <line x1="276" y1="109" x2="324" y2="109" stroke="#334155" strokeWidth="2" />
              <line x1="162" y1="154" x2="162" y2="196" stroke="#334155" strokeWidth="2" />
              <line x1="438" y1="154" x2="438" y2="196" stroke="#334155" strokeWidth="2" />
              {/* Registers */}
              <rect x="48" y="196" width="228" height="88" rx="10" fill="#f1f5f9" stroke="#475569" strokeWidth="2" />
              <text x="162" y="234" textAnchor="middle" fill="#0f172a" fontSize="15" fontWeight="700">Registers</text>
              <text x="162" y="256" textAnchor="middle" fill="#334155" fontSize="11">Current instruction / result</text>
              {/* Cache */}
              <rect x="324" y="196" width="228" height="88" rx="10" fill="#ccfbf1" stroke="#0f766e" strokeWidth="2" />
              <text x="438" y="234" textAnchor="middle" fill="#134e4a" fontSize="15" fontWeight="700">Cache Memory</text>
              <text x="438" y="256" textAnchor="middle" fill="#115e59" fontSize="11">Frequent instructions (fast)</text>
            </svg>
            {renderHotspotOverlay()}
          </div>
        )}

        {diagram === 'network' && (
          <div className="relative mx-auto max-w-xl aspect-[16/9] rounded-lg border border-slate-300 bg-slate-50 overflow-hidden">
            <svg viewBox="0 0 600 338" className="w-full h-full" role="img" aria-label="Star LAN network diagram connected to router and internet">
              {/* Lines */}
              <line x1="96" y1="88" x2="300" y2="169" stroke="#475569" strokeWidth="3" />
              <line x1="96" y1="248" x2="300" y2="169" stroke="#475569" strokeWidth="3" />
              <line x1="300" y1="169" x2="495" y2="82" stroke="#0284c7" strokeWidth="3" />
              <line x1="300" y1="169" x2="495" y2="248" stroke="#475569" strokeWidth="3" />
              <line x1="510" y1="82" x2="570" y2="38" stroke="#0284c7" strokeWidth="2" strokeDasharray="5,4" />
              {/* PC */}
              <rect x="32" y="52" width="128" height="72" rx="8" fill="#ffffff" stroke="#334155" strokeWidth="2" />
              <text x="96" y="84" textAnchor="middle" fill="#0f172a" fontSize="13" fontWeight="700">Desktop PC</text>
              <text x="96" y="103" textAnchor="middle" fill="#475569" fontSize="10">Workstation 1</text>
              {/* Printer */}
              <rect x="32" y="212" width="128" height="72" rx="8" fill="#ffffff" stroke="#334155" strokeWidth="2" />
              <text x="96" y="244" textAnchor="middle" fill="#0f172a" fontSize="13" fontWeight="700">Network Printer</text>
              <text x="96" y="263" textAnchor="middle" fill="#475569" fontSize="10">Shared Output</text>
              {/* Central Switch */}
              <rect x="210" y="128" width="180" height="82" rx="10" fill="#dcfce7" stroke="#15803d" strokeWidth="2.5" />
              <text x="300" y="164" textAnchor="middle" fill="#14532d" fontSize="15" fontWeight="700">Central Switch</text>
              <text x="300" y="185" textAnchor="middle" fill="#166534" fontSize="11">LAN Star Hub</text>
              {/* Router */}
              <rect x="434" y="42" width="136" height="80" rx="10" fill="#e0f2fe" stroke="#0369a1" strokeWidth="2.5" />
              <text x="502" y="76" textAnchor="middle" fill="#0c4a6e" fontSize="14" fontWeight="700">Router</text>
              <text x="502" y="96" textAnchor="middle" fill="#075985" fontSize="10">To Internet (WAN)</text>
              {/* WAP */}
              <rect x="434" y="212" width="136" height="72" rx="8" fill="#ccfbf1" stroke="#0f766e" strokeWidth="2" />
              <text x="502" y="244" textAnchor="middle" fill="#134e4a" fontSize="13" fontWeight="700">Wireless AP</text>
              <text x="502" y="263" textAnchor="middle" fill="#115e59" fontSize="10">Wi-Fi Laptops</text>
            </svg>
            {renderHotspotOverlay()}
          </div>
        )}

        {diagram === 'flowchart' && (
          <div className="relative mx-auto max-w-md aspect-[4/4.2] rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
            <svg viewBox="0 0 360 380" className="w-full h-full" role="img" aria-label="Flowchart diagram">
              <defs>
                <marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L6,3 z" fill="#334155" />
                </marker>
              </defs>
              {/* Oval Start */}
              <rect x="115" y="18" width="130" height="52" rx="26" fill="#e0f2fe" stroke="#0369a1" strokeWidth="2.5" />
              <text x="180" y="49" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0c4a6e">
                {(diagramData?.steps as string[] | undefined)?.[0] || 'Start'}
              </text>
              <line x1="180" y1="70" x2="180" y2="98" stroke="#334155" strokeWidth="2" markerEnd="url(#arr)" />
              {/* Parallelogram Input */}
              <polygon points="105,102 275,102 255,156 85,156" fill="#fef3c7" stroke="#b45309" strokeWidth="2.5" />
              <text x="180" y="134" textAnchor="middle" fontSize="12" fontWeight="700" fill="#78350f">
                {(diagramData?.steps as string[] | undefined)?.[1] || 'Input data'}
              </text>
              <line x1="180" y1="156" x2="180" y2="182" stroke="#334155" strokeWidth="2" markerEnd="url(#arr)" />
              {/* Diamond Decision */}
              <polygon points="180,185 268,228 180,271 92,228" fill="#ccfbf1" stroke="#0f766e" strokeWidth="2.5" />
              <text x="180" y="232" textAnchor="middle" fontSize="12" fontWeight="700" fill="#134e4a">
                {(diagramData?.steps as string[] | undefined)?.[2] || 'Valid?'}
              </text>
              <text x="275" y="222" fontSize="11" fontWeight="700" fill="#b91c1c">No</text>
              <text x="190" y="286" fontSize="11" fontWeight="700" fill="#15803d">Yes</text>
              <line x1="180" y1="271" x2="180" y2="296" stroke="#334155" strokeWidth="2" markerEnd="url(#arr)" />
              {/* Rectangle Process */}
              <rect x="92" y="300" width="176" height="58" rx="4" fill="#dcfce7" stroke="#15803d" strokeWidth="2.5" />
              <text x="180" y="334" textAnchor="middle" fontSize="13" fontWeight="700" fill="#14532d">
                {(diagramData?.steps as string[] | undefined)?.[3] || 'Process Action'}
              </text>
            </svg>
            {renderHotspotOverlay()}
          </div>
        )}

        {diagram === 'webpage' && (
          <div className="relative mx-auto max-w-xl aspect-[16/9] rounded-lg border-2 border-slate-400 bg-white overflow-hidden">
            <div className="h-[13%] bg-slate-200 border-b border-slate-300 flex items-center px-3 gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-slate-400" />
              <div className="w-2.5 h-2.5 rounded-full bg-slate-400" />
              <div className="px-3 py-0.5 rounded-t bg-white text-[11px] font-medium text-slate-700 border border-b-0 border-slate-300">
                Browser Tab
              </div>
            </div>
            <div className="h-[18%] bg-slate-100 border-b border-slate-300 flex items-center px-3 gap-2">
              <div className="flex-1 bg-white border border-slate-300 rounded px-2.5 py-1 font-mono text-xs sm:text-sm text-slate-800 truncate flex items-center gap-1.5">
                {String(diagramData?.url || '').startsWith('https://') ? (
                  <span className="font-bold text-emerald-700">Lock · https://</span>
                ) : (
                  <span className="font-bold text-red-700">! http://</span>
                )}
                <span>{String(diagramData?.url || '').replace(/^https?:\/\//, '')}</span>
              </div>
            </div>
            <div className="p-6 flex flex-col justify-between h-[69%] bg-white">
              <div>
                <h4 className="text-xl font-bold text-slate-900">{String(diagramData?.heading || 'Web Page')}</h4>
                <p className="text-sm text-slate-600 mt-1">Sign in carefully after checking the browser address bar above.</p>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <span className="text-xs font-medium text-slate-500 underline">Help &amp; Privacy</span>
                <span className="px-4 py-1.5 rounded bg-slate-800 text-white text-xs font-semibold">Continue</span>
              </div>
            </div>
            {renderHotspotOverlay()}
          </div>
        )}

        {diagram === 'email' && (
          <div className="relative mx-auto max-w-xl rounded-lg border-2 border-slate-300 bg-white overflow-hidden font-sans text-sm">
            <div className="bg-slate-100 px-4 py-2 border-b border-slate-300 text-xs font-semibold text-slate-600">
              Inbox Message Preview
            </div>
            <div className="p-4 space-y-2.5 min-h-[210px]">
              <div className="p-2 rounded bg-slate-50 border border-slate-200">
                <span className="font-semibold text-slate-600 mr-2">From:</span>
                <span className="font-mono text-xs sm:text-sm text-slate-900">{String(diagramData?.from || '')}</span>
              </div>
              <div className="p-2 rounded bg-slate-50 border border-slate-200">
                <span className="font-semibold text-slate-600 mr-2">Subject:</span>
                <span className="font-semibold text-slate-900">{String(diagramData?.subject || '')}</span>
              </div>
              <div className="p-2.5 rounded border border-slate-200 text-slate-800 leading-relaxed">
                {String(diagramData?.body || '')}
              </div>
              <div className="p-2 rounded bg-amber-50 border border-amber-200">
                <span className="font-semibold text-amber-900 mr-2">Link:</span>
                <span className="font-mono text-xs sm:text-sm text-sky-800 underline">{String(diagramData?.link || '')}</span>
              </div>
            </div>
            {renderHotspotOverlay()}
          </div>
        )}

        {diagram === 'code' && (
          <pre className="p-4 rounded-lg bg-slate-900 text-slate-100 font-mono text-sm overflow-x-auto leading-relaxed">
            {((diagramData?.code as string[] | undefined) || []).map((line, i) => (
              <div key={i} className="flex gap-4">
                <span className="text-slate-500 select-none w-4 text-right tabular-nums">{i + 1}</span>
                <span>{line}</span>
              </div>
            ))}
          </pre>
        )}

        {diagram === 'table' && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-800">
                  {((diagramData?.headers as string[] | undefined) || []).map((h, i) => (
                    <th key={i} className="text-left px-3 py-2 border border-slate-300 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {((diagramData?.rows as string[][] | undefined) || []).map((row, ri) => (
                  <tr key={ri} className="odd:bg-white even:bg-slate-50">
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 border border-slate-300 text-slate-800 tabular-nums">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {diagram === 'binary-grid' && (
          <div className="overflow-x-auto">
            <table className="w-full max-w-lg mx-auto text-center border-collapse font-mono tabular-nums">
              <thead>
                <tr className="bg-sky-50 text-sky-900">
                  {[128, 64, 32, 16, 8, 4, 2, 1].map((w) => (
                    <th key={w} className="border border-sky-200 px-2 py-2 text-xs sm:text-sm font-bold">
                      {w}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {((diagramData?.bits as string[] | undefined) || ['0', '0', '0', '0', '0', '0', '0', '0']).map((b, i) => (
                    <td
                      key={i}
                      className={`border border-slate-300 px-2 py-2.5 text-base font-bold ${
                        b === '1' ? 'bg-emerald-50 text-emerald-900' : 'bg-white text-slate-500'
                      }`}
                    >
                      {b}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </figure>
  );
}
