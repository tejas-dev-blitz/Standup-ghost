import { useCallback, useState } from 'react';

export const BLOCKER_MEMORY_KEY = 'sg_blockers';

export interface BlockerMemoryRecord {
  key: string;
  text: string;
  firstSeen: string;
  lastSeen: string;
  exorcisedAt: string | null;
}

function todayLocal(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function normalizeBlockerKey(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').replace(/[.!?,;:]+$/g, '').trim();
}

function dateValue(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).getTime();
}

export function calendarDaysSince(date: string, today = todayLocal()): number {
  return Math.max(0, Math.round((dateValue(today) - dateValue(date)) / 86400000));
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function readMemory(): BlockerMemoryRecord[] {
  try {
    const raw = localStorage.getItem(BLOCKER_MEMORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((entry: unknown) => {
      if (!entry || typeof entry !== 'object') return [];
      const candidate = entry as Record<string, unknown>;
      if (
        typeof candidate.key !== 'string' ||
        typeof candidate.text !== 'string' ||
        !isDate(candidate.firstSeen) ||
        !isDate(candidate.lastSeen) ||
        !(candidate.exorcisedAt === null || isDate(candidate.exorcisedAt))
      ) {
        return [];
      }
      return [{
        key: candidate.key,
        text: candidate.text,
        firstSeen: candidate.firstSeen,
        lastSeen: candidate.lastSeen,
        exorcisedAt: candidate.exorcisedAt,
      }];
    });
  } catch {
    return [];
  }
}

function writeMemory(records: BlockerMemoryRecord[]): void {
  try {
    localStorage.setItem(BLOCKER_MEMORY_KEY, JSON.stringify(records));
  } catch {
    // Storage is optional; the in-memory state still keeps the app usable.
  }
}

function pruneMemory(records: BlockerMemoryRecord[], today: string): BlockerMemoryRecord[] {
  return records
    .filter((record) => calendarDaysSince(record.lastSeen, today) <= 30)
    .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))
    .slice(0, 200);
}

export function useBlockerMemory() {
  const [records, setRecords] = useState<BlockerMemoryRecord[]>(readMemory);

  const commit = useCallback((next: BlockerMemoryRecord[]) => {
    const pruned = pruneMemory(next, todayLocal());
    setRecords(pruned);
    writeMemory(pruned);
  }, []);

  const rememberBlockers = useCallback((blockers: string[]): string[] => {
    const today = todayLocal();
    const next = pruneMemory(records, today);
    const visible: string[] = [];

    blockers.forEach((text) => {
      const key = normalizeBlockerKey(text);
      const index = next.findIndex((record) => record.key === key);
      if (index === -1) {
        next.push({ key, text, firstSeen: today, lastSeen: today, exorcisedAt: null });
        visible.push(text);
        return;
      }

      const record = next[index];
      if (record.exorcisedAt === today) return;
      if (record.exorcisedAt && record.exorcisedAt < today) {
        next[index] = { ...record, text, firstSeen: today, lastSeen: today, exorcisedAt: null };
      } else {
        next[index] = { ...record, text, lastSeen: today };
      }
      visible.push(text);
    });

    commit(next);
    return visible;
  }, [commit, records]);

  const exorcise = useCallback((text: string) => {
    const today = todayLocal();
    const key = normalizeBlockerKey(text);
    const next = [...records];
    const index = next.findIndex((record) => record.key === key);
    if (index === -1) {
      next.push({ key, text, firstSeen: today, lastSeen: today, exorcisedAt: today });
    } else {
      next[index] = { ...next[index], exorcisedAt: today };
    }
    commit(next);
  }, [commit, records]);

  const undo = useCallback((text: string) => {
    const key = normalizeBlockerKey(text);
    commit(records.map((record) => (
      record.key === key ? { ...record, exorcisedAt: null } : record
    )));
  }, [commit, records]);

  const forgetAll = useCallback(() => {
    try {
      localStorage.removeItem(BLOCKER_MEMORY_KEY);
    } catch {
      // Storage is optional; forgetting the in-memory state still succeeds.
    }
    setRecords([]);
  }, []);

  const recordFor = useCallback((text: string) => {
    return records.find((record) => record.key === normalizeBlockerKey(text));
  }, [records]);

  const exorcisedThisWeek = records.filter((record) => (
    record.exorcisedAt !== null && calendarDaysSince(record.exorcisedAt) <= 7
  )).length;

  return { records, rememberBlockers, exorcise, undo, forgetAll, recordFor, exorcisedThisWeek };
}
