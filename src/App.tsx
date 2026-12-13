import { ScanLine } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Background from '@/components/Background';
import NotesInput from '@/components/NotesInput';
import StandupCard from '@/components/StandupCard';
import Toast from '@/components/Toast';
import { calendarDaysSince, normalizeBlockerKey, useBlockerMemory } from '@/lib/blockerMemory';
import { parseNotes, type ParsedStandup } from '@/lib/parse';

const STORAGE_KEY = 'standup-ghost:notes';

function formatSlackSection(label: string, items: string[]): string {
  if (items.length === 0) return `*${label}:* None`;
  return `*${label}:*\n${items.map((item) => `• ${item}`).join('\n')}`;
}

export default function App() {
  const [notes, setNotes] = useState<string>('');
  const [standup, setStandup] = useState<ParsedStandup | null>(null);
  const [copied, setCopied] = useState(false);
  const [summoning, setSummoning] = useState(false);
  const [undoText, setUndoText] = useState<string | null>(null);
  const [forgetDialogOpen, setForgetDialogOpen] = useState(false);
  const pendingResultRef = useRef<ParsedStandup | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const { records, rememberBlockers, exorcise, undo, forgetAll } = useBlockerMemory();

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setNotes(saved);
      setStandup(parseNotes(saved));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, notes);
  }, [notes]);

  const blockerCount = standup?.blockers.length ?? 0;
  const possessed = blockerCount >= 3;

  const handleGenerate = () => {
    const result = parseNotes(notes);
    pendingResultRef.current = {
      ...result,
      blockers: rememberBlockers(result.blockers),
    };
    setSummoning(true);
    window.setTimeout(() => {
      setStandup(pendingResultRef.current);
      pendingResultRef.current = null;
      setSummoning(false);
    }, 700);
  };

  const handleClear = () => {
    setNotes('');
    setStandup(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleCopy = async () => {
    if (!standup) return;
    const text = [
      formatSlackSection('Yesterday', standup.yesterday),
      formatSlackSection('Today', standup.today),
      formatSlackSection('Blockers', standup.blockers.map((blocker) => {
        const record = records.find((candidate) => candidate.key === normalizeBlockerKey(blocker));
        const days = record ? calendarDaysSince(record.firstSeen) : 0;
        return days >= 3 ? `${blocker} (haunting for ${days} days)` : blocker;
      })),
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleExorcise = (text: string) => {
    exorcise(text);
    setUndoText(text);
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => setUndoText(null), 6000);
  };

  const handleRemoveBlocker = (text: string) => {
    setStandup((current) => current ? { ...current, blockers: current.blockers.filter((blocker) => blocker !== text) } : current);
  };

  const handleUndo = () => {
    if (!undoText) return;
    const restored = undoText;
    undo(restored);
    setStandup((current) => current && !current.blockers.some((blocker) => normalizeBlockerKey(blocker) === normalizeBlockerKey(restored))
      ? { ...current, blockers: [...current.blockers, restored] }
      : current);
    setUndoText(null);
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
  };

  const handleForget = () => {
    forgetAll();
    setForgetDialogOpen(false);
  };

  return (
    <div className={`app-shell relative flex flex-col overflow-x-hidden text-emerald-50 ${summoning ? 'summoning-shell' : ''}`}>
      <Background possessed={possessed} ritualActive={summoning} />

      <main className="app-container relative flex flex-1 flex-col py-8 sm:py-12 lg:py-14">
        <header className="app-header mb-6 flex flex-col items-center text-center sm:mb-8">
          <div className={`ritual-status mb-4 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.28em] ${summoning ? 'ritual-status-active' : ''}`}>
            <span className="ritual-rule h-px w-8" />
            {summoning ? 'Séance console · breach detected' : 'Séance console · signal active'}
            <span className="ritual-rule h-px w-8" />
          </div>
          <h1 className={`app-title font-cinzel mt-5 font-bold tracking-wide sm:mt-6 ${summoning || possessed ? 'title-flicker-fast' : 'title-flicker'}`} style={{ fontSize: 'clamp(1.75rem, 5vw, 3rem)', background: 'none', color: summoning || possessed ? '#ff8b9e' : '#a7f3d0', WebkitTextFillColor: summoning || possessed ? '#ff8b9e' : '#a7f3d0', textShadow: summoning || possessed ? '0 0 18px rgba(255,59,92,0.32)' : '0 0 20px rgba(124,255,178,0.2)', transition: 'color 520ms cubic-bezier(0.22, 1, 0.36, 1), text-shadow 520ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
            Standup Ghost
          </h1>
          <p className={`ritual-tagline mt-2 max-w-md ${summoning ? 'ritual-tagline-active' : ''}`} style={{ fontSize: 'clamp(0.9rem, 2.2vw, 1.125rem)' }}>
            Summon your standup from the chaos.
          </p>
        </header>

        <div className="flex flex-col" style={{ gap: 'clamp(16px, 3vw, 32px)' }}>
          <NotesInput value={notes} onChange={setNotes} onGenerate={handleGenerate} onClear={handleClear} summoning={summoning} />

          {standup ? (
            <StandupCard standup={standup} copied={copied} onCopy={handleCopy} blockerRecords={records} onExorcise={handleExorcise} onRemoveBlocker={handleRemoveBlocker} />
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-emerald-300/15 bg-white/[0.015] px-6 py-8 text-center backdrop-blur-sm sm:py-10">
              <ScanLine size={42} className="opacity-25 text-emerald-200/40" strokeWidth={1.25} />
              <p className="text-sm text-emerald-300/45">Nothing haunts this place yet. Summon a standup above.</p>
            </div>
          )}
        </div>

        <footer className="mt-auto flex flex-col items-center gap-3 pt-8 text-center text-xs text-emerald-300/40 sm:pt-10">
          <span className="candle-flicker inline-flex items-center gap-1.5">Made with questionable amounts of coffee.</span>
          <button type="button" onClick={() => setForgetDialogOpen(true)} className="tap-target rounded-md px-2 py-1 text-emerald-200/55 underline decoration-emerald-200/20 underline-offset-4 transition hover:text-rose-200 hover:decoration-rose-200/60">Forget all hauntings</button>
        </footer>
      </main>

      <Toast visible={copied} />
      <Toast visible={undoText !== null} message="Blocker exorcised ·" actionLabel="Undo" onAction={handleUndo} />
      <div aria-live="polite" className="sr-only">{undoText ? 'Blocker exorcised' : ''}</div>
      {forgetDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="presentation">
          <div role="dialog" aria-modal="true" aria-labelledby="forget-title" className="w-full max-w-md rounded-2xl border border-rose-300/25 bg-[#0a0d10] p-5 shadow-2xl shadow-black/70">
            <h2 id="forget-title" className="font-cinzel text-base font-semibold text-emerald-50">Forget all hauntings?</h2>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/65">This clears the remembered age of all blockers on this device.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setForgetDialogOpen(false)} className="tap-target rounded-xl border border-emerald-300/20 px-4 py-2 text-sm text-emerald-100/75 transition hover:bg-emerald-400/10">Cancel</button>
              <button type="button" onClick={handleForget} className="tap-target rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-sm font-medium text-rose-100 transition hover:bg-rose-500/25">Forget</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
