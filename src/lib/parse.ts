export type Section = 'yesterday' | 'today' | 'blockers';

export interface ParsedStandup {
  yesterday: string[];
  today: string[];
  blockers: string[];
}

// Past-tense action verbs. If a line STARTS with one of these, it goes to
// YESTERDAY regardless of any blocker words (bug, error, issue, failing) it
// may also contain.
const YESTERDAY_VERBS = [
  'fixed',
  'added',
  'built',
  'merged',
  'shipped',
  'finished',
  'completed',
  'wrote',
  'updated',
  'refactored',
  'implemented',
  'deployed',
  'resolved',
  'removed',
  'created',
  'reviewed',
  'tested',
  'cleaned',
  'optimized',
  'released',
  'migrated',
  'discussed',
  'debugged',
];

// Negation / resolved phrases -> YESTERDAY. Checked first (before verbs).
const RESOLVED_PHRASES = [
  'unblocked',
  'no longer waiting',
  'no longer blocked',
  'nothing blocking',
  'not blocked',
];

// Future-intent phrases. Matched anywhere in the line (whole-word).
const TODAY_PHRASES = [
  'will',
  'going to',
  'plan to',
  'todo',
  'to do',
  'need to',
  'next',
  'tomorrow',
  "don't forget",
  'remember to',
  'follow up',
];

// Phrases that, when a line STARTS with one, send it to TODAY. Checked after
// resolved/verb rules, so they only win if no earlier rule matched.
const TODAY_START_PHRASES = [
  'working on',
  'looking into',
  'continuing',
  'continue with',
];

// Blocker phrases. Note: standalone "bug" and "error" are intentionally
// absent — only the phrasal forms "bug in" and "error in" are blockers.
// Bare "can't" is removed in favor of specific "can't <verb>" phrases.
const BLOCKER_PHRASES = [
  'blocked',
  'stuck',
  'waiting on',
  "can't deploy",
  "can't access",
  "can't proceed",
  'cannot',
  'unable to',
  'issue with',
  'bug in',
  'error in',
  'failing',
  'no ETA',
  'no response',
  'no reply',
  'dependency on',
  'awaiting',
  'pending approval',
];

// Exact header labels to skip (compared ignoring case, apostrophes, and
// trailing punctuation).
const HEADER_LABELS = [
  'yesterday',
  'today',
  'todays plan',
  'plan for today',
  'blockers',
  'blocker',
  'notes',
  'updates',
  'standup',
];

// Escape regex special chars in a phrase.
function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Whole-word matcher. \b on both sides means "debug" won't match "bug".
// Multi-word phrases get \b on the outer edges, which still works correctly.
function buildMatcher(phrase: string): RegExp {
  return new RegExp(`\\b${escapeRegex(phrase)}\\b`, 'i');
}

// Matcher anchored to the start of the (trimmed) line.
function buildStartMatcher(phrase: string): RegExp {
  return new RegExp(`^\\s*${escapeRegex(phrase)}\\b`, 'i');
}

const RESOLVED_MATCHERS = RESOLVED_PHRASES.map(buildMatcher);
const YESTERDAY_START_MATCHERS = YESTERDAY_VERBS.map(buildStartMatcher);
const TODAY_MATCHERS = TODAY_PHRASES.map(buildMatcher);
const TODAY_START_MATCHERS = TODAY_START_PHRASES.map(buildStartMatcher);
const BLOCKER_MATCHERS = BLOCKER_PHRASES.map(buildMatcher);

function startsWithYesterdayVerb(line: string): boolean {
  return YESTERDAY_START_MATCHERS.some((re) => re.test(line));
}

function startsWithTodayPhrase(line: string): boolean {
  return TODAY_START_MATCHERS.some((re) => re.test(line));
}

function matchesAny(line: string, matchers: RegExp[]): boolean {
  return matchers.some((re) => re.test(line));
}

// Count letter characters.
function letterCount(s: string): number {
  const matches = s.match(/[A-Za-z]/g);
  return matches ? matches.length : 0;
}

// Normalize for header-label comparison: lowercase, drop apostrophes, trim
// trailing punctuation and whitespace.
function normalizeLabel(s: string): string {
  return s
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/[.!?,;:\s]+$/g, '')
    .trim();
}

function isHeaderLine(line: string): boolean {
  // ends with a colon and nothing meaningful after it
  if (/^[^:]*:\s*$/.test(line)) return true;
  // starts with "daily standup" or "standup notes"
  if (/^daily\s+standup/i.test(line)) return true;
  if (/^standup\s+notes/i.test(line)) return true;
  // exact label match
  if (HEADER_LABELS.includes(normalizeLabel(line))) return true;
  return false;
}

function startsWithUrl(line: string): boolean {
  return /^https?:\/\//i.test(line);
}

// Strip leading list markers — only when followed by whitespace. Markers
// without trailing space (e.g. "**bold** text") are left intact.
function stripLeadingMarker(line: string): string {
  // bullet/symbol markers requiring trailing whitespace
  let out = line.replace(/^[-*•▪◦●→➤>–—]\s+/, '');
  // checkbox markers [ ], [x], [X] — require trailing whitespace
  out = out.replace(/^\[[ xX]\]\s+/, '');
  // numbering like "1." or "2)" — require trailing whitespace
  out = out.replace(/^\d+[.)]\s+/, '');
  return out.trim();
}

// Remove trailing "." and "!" from the displayed text.
function stripTrailingTerminalDot(text: string): string {
  return text.replace(/[.!]+$/g, '');
}

// Dedupe key: lowercase, trim, collapse whitespace, strip trailing punctuation.
function dedupeKey(s: string): string {
  return s
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!?,;:]+$/g, '')
    .trim();
}

function cleanLine(raw: string): string {
  let line = raw.trim();
  // strip markers BEFORE any classification or capitalization
  line = stripLeadingMarker(line);
  if (!line) return '';

  // skip header-style lines
  if (isHeaderLine(line)) return '';
  // skip lines with fewer than 3 letter characters
  if (letterCount(line) < 3) return '';

  // capitalize first letter only if not a URL
  if (!startsWithUrl(line)) {
    line = line.charAt(0).toUpperCase() + line.slice(1);
  }
  return line;
}

export function parseNotes(notes: string): ParsedStandup {
  const lines = notes
    .split(/\r?\n/)
    .map((l) => cleanLine(l))
    .filter((l) => l.length > 0);

  const seen = new Set<string>();
  const deduped: string[] = [];
  for (const l of lines) {
    const key = dedupeKey(l);
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(stripTrailingTerminalDot(l));
    }
  }

  const result: ParsedStandup = {
    yesterday: [],
    today: [],
    blockers: [],
  };

  for (const line of deduped) {
    // 1. Negation / resolved phrases -> YESTERDAY
    if (matchesAny(line, RESOLVED_MATCHERS)) {
      result.yesterday.push(line);
      continue;
    }
    // 2. Starts with a past-tense action verb -> YESTERDAY (even with bug/error)
    if (startsWithYesterdayVerb(line)) {
      result.yesterday.push(line);
      continue;
    }
    // 3. Future-intent phrase anywhere -> TODAY
    if (matchesAny(line, TODAY_MATCHERS)) {
      result.today.push(line);
      continue;
    }
    // 3b. Starts with an ongoing-work phrase -> TODAY
    if (startsWithTodayPhrase(line)) {
      result.today.push(line);
      continue;
    }
    // 4. Blocker phrase -> BLOCKERS
    if (matchesAny(line, BLOCKER_MATCHERS)) {
      result.blockers.push(line);
      continue;
    }
    // 5. Unmatched -> YESTERDAY by default
    result.yesterday.push(line);
  }

  return result;
}

export function toSlackText(s: ParsedStandup): string {
  const fmt = (label: string, items: string[]) => {
    if (items.length === 0) return `*${label}:* None`;
    const body = items.map((i) => `• ${i}`).join('\n');
    return `*${label}:*\n${body}`;
  };
  return [fmt('Yesterday', s.yesterday), fmt('Today', s.today), fmt('Blockers', s.blockers)].join(
    '\n\n',
  );
}
