import { AlertTriangle, Check, Copy, Flame, Hourglass, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { BlockerMemoryRecord } from '@/lib/blockerMemory';
import { calendarDaysSince, normalizeBlockerKey } from '@/lib/blockerMemory';
import type { ParsedStandup } from '@/lib/parse';

interface StandupCardProps {
  standup: ParsedStandup;
  copied: boolean;
  onCopy: () => void;
  blockerRecords: BlockerMemoryRecord[];
  onExorcise: (text: string) => void;
  onRemoveBlocker: (text: string) => void;
}

interface SectionProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  items: string[];
  accentText: string;
  accentDot: string;
  accentBadge: string;
  thumbColor: string;
  topGlow: string;
  emptyText: string;
  delay: number;
  spanFull?: boolean;
  oldCount?: number;
  blockerRecords?: BlockerMemoryRecord[];
  onExorcise?: (text: string) => void;
  onRemoveBlocker?: (text: string) => void;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function Section({
  title,
  subtitle,
  icon,
  items,
  accentText,
  accentDot,
  accentBadge,
  thumbColor,
  topGlow,
  emptyText,
  delay,
  spanFull,
  oldCount = 0,
  blockerRecords = [],
  onExorcise,
  onRemoveBlocker,
}: SectionProps) {
  const [exorcising, setExorcising] = useState<Set<string>>(new Set());
  const visibleCount = items.length - exorcising.size;
  const isCurses = Boolean(onExorcise && onRemoveBlocker);

  const handleExorcise = (item: string) => {
    if (!onExorcise || !onRemoveBlocker) return;
    const key = item;
    if (exorcising.has(key)) return;
    setExorcising((current) => new Set(current).add(key));
    onExorcise(item);
    const remove = () => {
      onRemoveBlocker(item);
      setExorcising((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      });
    };
    if (prefersReducedMotion()) {
      remove();
    } else {
      window.setTimeout(remove, 500);
    }
  };

  return (
    <div
      className={`tomb-rise tomb-scroll break-anywhere flex flex-col rounded-t-[28px] rounded-b-2xl border border-white/10 bg-[#070b0e]/70 p-4 shadow-lg shadow-black/40 backdrop-blur-md sm:p-5 ${
        spanFull ? 'md:col-span-2 lg:col-span-1' : ''
      } ${oldCount > 0 ? 'cursed-glow' : ''}`}
      style={{
        animationDelay: `${delay}ms`,
        ['--thumb' as string]: thumbColor,
        boxShadow: oldCount > 0 ? undefined : `inset 0 14px 30px -20px ${topGlow}, 0 12px 30px rgba(0,0,0,0.45)`,
      } as React.CSSProperties}
    >
      <div className="mb-3 flex items-start gap-2">
        <span className={accentText}>{icon}</span>
        <div className="min-w-0 flex-1">
          <h3 className="font-cinzel truncate text-sm font-semibold tracking-wide text-emerald-50">
            {title}
          </h3>
          <span className="text-[11px] uppercase tracking-wider text-emerald-200/40">
            {subtitle}
          </span>
          {oldCount > 0 && (
            <p className="curse-pressure mt-1 text-[11px] text-rose-200/70">
              {oldCount} old curse{oldCount === 1 ? '' : 's'} still lingering
            </p>
          )}
        </div>
        <span
          className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${accentBadge}`}
          style={{ boxShadow: `0 0 10px ${topGlow}` }}
        >
          {visibleCount}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-sm italic text-emerald-300/40">{emptyText}</p>
      ) : (
        <ul className="tomb-scroll space-y-2 overflow-y-auto pr-1" style={{ maxHeight: 'clamp(280px, 60vh, 640px)' }}>
          {items.map((item) => {
            const record = blockerRecords.find((candidate) => candidate.key === normalizeBlockerKey(item));
            const hauntingDays = record ? calendarDaysSince(record.firstSeen) : 0;
            const isExorcising = exorcising.has(item);
            return (
              <li
                key={item}
                className={`curse-line font-mono flex min-w-0 items-start gap-2 rounded-md px-1.5 py-1.5 text-sm leading-relaxed text-emerald-50/90 transition hover:bg-emerald-400/5 ${isExorcising ? 'curse-line-exiting' : ''}`}
              >
                <span className={`mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full ${accentDot}`} style={{ boxShadow: `0 0 6px ${topGlow}` }} />
                <span className="break-anywhere min-w-0 flex-1">
                  {item}
                  {isCurses && hauntingDays >= 1 && (
                    <span className={`haunting-badge haunting-${hauntingDays >= 7 ? 'old' : hauntingDays >= 3 ? 'warm' : 'new'}`}>
                      Haunting for {hauntingDays} {hauntingDays === 1 ? 'day' : 'days'}
                    </span>
                  )}
                </span>
                {isCurses && (
                  <button
                    type="button"
                    onClick={() => handleExorcise(item)}
                    disabled={isExorcising}
                    aria-label="Exorcise this blocker"
                    title="Mark as resolved"
                    className="tap-target exorcise-button flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg text-rose-200/75 transition hover:bg-rose-500/15 hover:text-rose-100 disabled:cursor-default"
                  >
                    <Sparkles size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function StandupCard({
  standup,
  copied,
  onCopy,
  blockerRecords,
  onExorcise,
  onRemoveBlocker,
}: StandupCardProps) {
  const oldCount = blockerRecords.filter((record) => !record.exorcisedAt && calendarDaysSince(record.firstSeen) >= 3).length;
  const [sparkle, setSparkle] = useState(false);
  const previousTally = useRef(0);
  const exorcisedThisWeek = blockerRecords.filter((record) => record.exorcisedAt && calendarDaysSince(record.exorcisedAt) <= 7).length;

  useEffect(() => {
    if (exorcisedThisWeek > previousTally.current) {
      setSparkle(true);
      const timer = window.setTimeout(() => setSparkle(false), 700);
      previousTally.current = exorcisedThisWeek;
      return () => window.clearTimeout(timer);
    }
    previousTally.current = exorcisedThisWeek;
  }, [exorcisedThisWeek]);

  return (
    <div aria-live="polite" aria-label="Summoned standup" className="rounded-[20px] border border-emerald-300/15 bg-[#070b0e]/60 p-4 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-cinzel text-base font-semibold tracking-wide text-emerald-50">The Séance</h2>
        <button type="button" onClick={onCopy} aria-label="Copy the incantation to clipboard in Slack format" className="tap-target inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-400/25 px-3 py-1.5 text-xs font-medium text-emerald-200/85 transition hover:border-emerald-400/50 hover:bg-emerald-500/10 active:scale-95 sm:w-auto">
          {copied ? <Check size={14} className="text-emerald-300" /> : <Copy size={14} />}
          {copied ? 'Copied!' : 'Copy the Incantation'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 lg:auto-rows-fr">
        <Section title="The Past" subtitle="Yesterday" icon={<Hourglass size={16} />} accentText="text-emerald-300" accentDot="bg-emerald-400/80" accentBadge="bg-emerald-400/10 text-emerald-200" thumbColor="rgba(124,255,178,0.35)" topGlow="rgba(124,255,178,0.35)" items={standup.yesterday} emptyText="Nothing haunts this place yet." delay={0} />
        <Section title="The Haunting" subtitle="Today" icon={<Flame size={16} />} accentText="text-violet-300" accentDot="bg-violet-400/80" accentBadge="bg-violet-400/10 text-violet-200" thumbColor="rgba(139,124,255,0.35)" topGlow="rgba(139,124,255,0.35)" items={standup.today} emptyText="No plans conjured." delay={120} />
        <Section title="The Curses" subtitle="Blockers" icon={<AlertTriangle size={16} />} accentText="text-rose-300" accentDot="bg-rose-400/80" accentBadge="bg-rose-400/10 text-rose-200" thumbColor="rgba(255,59,92,0.35)" topGlow="rgba(255,59,92,0.35)" items={standup.blockers} emptyText="No curses — the veil is calm." delay={240} spanFull oldCount={oldCount} blockerRecords={blockerRecords} onExorcise={onExorcise} onRemoveBlocker={onRemoveBlocker} />
      </div>

      <div className="mt-4 flex items-center gap-2 border-t border-emerald-300/10 pt-3 text-xs text-emerald-200/55">
        <span>Exorcised this week: {exorcisedThisWeek}</span>
        {exorcisedThisWeek === 0 && <span className="text-emerald-200/35">No curses lifted yet this week.</span>}
        {sparkle && <Sparkles size={14} className="tally-sparkle text-amber-200" aria-hidden="true" />}
      </div>
    </div>
  );
}
