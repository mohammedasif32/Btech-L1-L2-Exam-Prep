import { useState } from 'react';
import { Calculator, StickyNote, Volume2, VolumeX, X } from 'lucide-react';
import { speakText, stopSpeaking } from '../utils/audio';

export type OverlayColor = 'white' | 'cream' | 'blue' | 'mint' | 'peach';

export const OVERLAY_OPTIONS: { id: OverlayColor; label: string; swatch: string }[] = [
  { id: 'white', label: 'White', swatch: '#ffffff' },
  { id: 'cream', label: 'Cream', swatch: '#fdf6e3' },
  { id: 'blue', label: 'Blue', swatch: '#ebf4fa' },
  { id: 'mint', label: 'Mint', swatch: '#edf7f0' },
  { id: 'peach', label: 'Peach', swatch: '#fdf0e8' },
];

interface StudentToolsProps {
  overlay: OverlayColor;
  onOverlayChange: (o: OverlayColor) => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  readAloudText: string;
  notepad: string;
  onNotepadChange: (s: string) => void;
}

export function StudentTools({
  overlay,
  onOverlayChange,
  zoom,
  onZoomChange,
  readAloudText,
  notepad,
  onNotepadChange,
}: StudentToolsProps) {
  const [openTool, setOpenTool] = useState<'none' | 'calc' | 'notes'>('none');
  const [speaking, setSpeaking] = useState(false);
  const [calcDisplay, setCalcDisplay] = useState('0');
  const [calcExpr, setCalcExpr] = useState('');

  const handleRead = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      speakText(readAloudText);
      setSpeaking(true);
    }
  };

  const pressCalc = (key: string) => {
    if (key === 'C') {
      setCalcDisplay('0');
      setCalcExpr('');
      return;
    }
    if (key === '←') {
      setCalcExpr((prev) => {
        const next = prev.slice(0, -1);
        setCalcDisplay(next || '0');
        return next;
      });
      return;
    }
    if (key === '=') {
      try {
        const safe = calcExpr.replace(/[^0-9+\-*/().\s]/g, '');
        if (!safe) return;
        const result = Function(`"use strict"; return (${safe})`)();
        const formatted = Number.isFinite(result) ? String(Math.round(result * 10000) / 10000) : 'Error';
        setCalcDisplay(formatted);
        setCalcExpr(formatted === 'Error' ? '' : formatted);
      } catch {
        setCalcDisplay('Error');
      }
      return;
    }
    setCalcExpr((prev) => {
      const next = prev + key;
      setCalcDisplay(next);
      return next;
    });
  };

  return (
    <div className="space-y-3 no-print">
      <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-2.5">
        <button
          type="button"
          onClick={() => setOpenTool(openTool === 'calc' ? 'none' : 'calc')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
            openTool === 'calc' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Calculator className="w-3.5 h-3.5" />
          Calculator
        </button>
        <button
          type="button"
          onClick={() => setOpenTool(openTool === 'notes' ? 'none' : 'notes')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
            openTool === 'notes' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <StickyNote className="w-3.5 h-3.5" />
          Notepad
        </button>
        <button
          type="button"
          onClick={handleRead}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
            speaking ? 'bg-sky-700 text-white border-sky-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          {speaking ? 'Stop Reading' : 'Read Aloud'}
        </button>

        <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Text:</span>
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(90, zoom - 10))}
            className="px-2 py-1 text-xs font-bold rounded border border-slate-200 hover:bg-slate-50"
            aria-label="Decrease text size"
          >
            A−
          </button>
          <span className="text-xs font-mono tabular-nums text-slate-700 w-9 text-center">{zoom}%</span>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(130, zoom + 10))}
            className="px-2 py-1 text-xs font-bold rounded border border-slate-200 hover:bg-slate-50"
            aria-label="Increase text size"
          >
            A+
          </button>
        </div>

        <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Colour:</span>
          {OVERLAY_OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => onOverlayChange(o.id)}
              title={o.label}
              aria-label={`Set reading background to ${o.label}`}
              aria-pressed={overlay === o.id}
              className={`w-6 h-6 rounded-full border-2 transition-transform ${
                overlay === o.id ? 'border-slate-900 scale-110' : 'border-slate-300'
              }`}
              style={{ backgroundColor: o.swatch }}
            />
          ))}
        </div>
      </div>

      {openTool === 'calc' && (
        <div className="bg-white border border-slate-300 rounded-xl p-4 max-w-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-700">Simple Calculator</span>
            <button type="button" onClick={() => setOpenTool('none')} aria-label="Close calculator">
              <X className="w-4 h-4 text-slate-500" />
            </button>
          </div>
          <div className="bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 text-right font-mono text-lg font-bold text-slate-900 mb-3 truncate tabular-nums">
            {calcDisplay}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', 'C', '+', '(', ')', '←', '='].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => pressCalc(k)}
                className={`py-2 rounded-lg text-sm font-semibold border ${
                  k === '='
                    ? 'bg-slate-900 text-white border-slate-900'
                    : k === 'C'
                      ? 'bg-red-50 text-red-800 border-red-200'
                      : 'bg-slate-50 text-slate-900 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      )}

      {openTool === 'notes' && (
        <div className="bg-white border border-slate-300 rounded-xl p-4 max-w-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-700">Rough Working Notepad (saved automatically)</span>
            <button type="button" onClick={() => setOpenTool('none')} aria-label="Close notepad">
              <X className="w-4 h-4 text-slate-500" />
            </button>
          </div>
          <textarea
            value={notepad}
            onChange={(e) => onNotepadChange(e.target.value)}
            placeholder="Use for binary weights (128 64 32 16 8 4 2 1) or Q18 planning notes..."
            className="w-full min-h-[120px] rounded-lg border border-slate-300 p-2.5 text-sm font-mono text-slate-900"
          />
        </div>
      )}
    </div>
  );
}
