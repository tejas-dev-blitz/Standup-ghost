import { Flame, Sparkles, Trash2 } from 'lucide-react';

interface NotesInputProps {
  value: string;
  onChange: (v: string) => void;
  onGenerate: () => void;
  onClear: () => void;
  summoning: boolean;
}

export default function NotesInput({
  value,
  onChange,
  onGenerate,
  onClear,
  summoning,
}: NotesInputProps) {
  const lineCount =
    value.trim() === '' ? 0 : value.trim().split(/\r?\n/).filter((l) => l.trim()).length;

  return (
    <div className="grimoire relative rounded-[20px] border border-emerald-300/15 bg-[#070b0e]/70 p-4 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-6">
      <span className="corner corner-tl" />
      <span className="corner corner-tr" />
      <span className="corner corner-bl" />
      <span className="corner corner-br" />

      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <label htmlFor="notes" className="flex items-center gap-2 text-sm font-medium text-emerald-100/80">
          <Flame size={15} className="text-emerald-300/80" />
          Whisper your messy notes into the void
        </label>
        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium tabular-nums text-emerald-300/70">
          {lineCount} {lineCount === 1 ? 'line' : 'lines'} whispered
        </span>
      </div>

      <textarea
        id="notes"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          'e.g.\n- fixed login bug\n- added dark mode toggle\n- will review PR #42\nwaiting on design assets\ncan\'t deploy until CI is green'
        }
        rows={9}
        aria-label="Work notes to summon into a standup"
        spellCheck={false}
        className={`font-mono w-full resize-y rounded-xl border border-emerald-300/15 bg-[#04070a]/80 px-3 py-3 text-base leading-relaxed text-emerald-50 outline-none transition placeholder:text-emerald-200/25 focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-500/30 sm:px-4 sm:text-sm ${
          summoning ? 'summoning-pulse summoning-red breathing' : ''
        }`}
        style={{
          minHeight: 'clamp(160px, 30vh, 320px)',
          caretColor: 'var(--caret)',
        }}
      />

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="order-2 text-xs text-emerald-300/45 sm:order-1">
          Lines are sorted by keywords. Unmatched lines go to The Past.
        </p>
        <div className="order-1 flex w-full flex-col gap-2 sm:order-2 sm:w-auto sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClear}
            disabled={!value}
            aria-label="Banish notes"
            className="tap-target inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-400/25 px-3.5 py-2 text-sm font-medium text-rose-200/80 transition hover:border-rose-400/50 hover:bg-rose-500/10 hover:text-rose-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 sm:w-auto"
          >
            <Trash2 size={15} />
            Banish
          </button>
          <button
            type="button"
            onClick={onGenerate}
            disabled={!value.trim() || summoning}
            aria-label="Summon standup from notes"
            className={`tap-target summon-button inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2 text-sm font-semibold text-[#04140c] shadow-lg shadow-emerald-500/30 transition hover:-translate-y-0.5 hover:from-emerald-300 hover:to-teal-300 hover:shadow-emerald-400/50 active:translate-y-0 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:shadow-emerald-500/30 disabled:active:scale-100 sm:w-auto sm:flex-none ${summoning ? 'summon-button-active' : ''}`}
          >
            {summoning ? (
              <>
                <span className="spin inline-block h-3.5 w-3.5 rounded-full border-2 border-[#04140c]/40 border-t-[#04140c]" />
                Summoning…
              </>
            ) : (
              <>
                <Sparkles size={15} />
                Summon Standup
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
