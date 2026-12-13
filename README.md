# Standup Ghost

Turn messy work notes into a clean daily standup, and see how long your blockers have been haunting you.

## What it does

Paste raw notes (commit messages, half-sentences, bullet fragments) and Standup Ghost sorts them into three sections:

| Card | Meaning |
|---|---|
| **The Past** | Yesterday: what you finished |
| **The Haunting** | Today: what you plan to do |
| **The Curses** | Blockers: what is stuck |

Then copy the result as Slack-ready text in one click.

## Features

- **Smart sorting:** rule-based classification handles past-tense verbs, future intent, blocker phrases and negations ("no longer waiting", "unblocked").
- **Note cleanup:** strips bullets, numbering and checkboxes, removes duplicates and junk lines, skips header lines, and leaves URLs untouched.
- **Haunting days:** blockers remember when they first appeared and show a badge ("Haunting for N days") that changes colour as they age. A line under The Curses warns when blockers are 3+ days old.
- **Exorcise with undo:** mark a blocker resolved, with a 6-second undo and a weekly "exorcised" tally.
- **Copy the Incantation:** Slack-formatted output (`*Yesterday:*`, `*Today:*`, `*Blockers:*`), with age notes added for older blockers.
- **Private by design:** no backend, no accounts, no network calls. Everything stays in your browser's localStorage, and you can wipe it with "Forget all hauntings".
- **Safe rendering:** all input is displayed as plain text. HTML, scripts and template syntax are never executed.
- **Responsive and accessible:** works from 320px to ultrawide, supports keyboard navigation, and respects reduced-motion settings.

## Tech stack

React · TypeScript · Vite · Tailwind CSS

## Run locally

```bash
git clone https://github.com/tejas-dev-blitz/standup-ghost.git
cd standup-ghost
npm install
npm run dev
```

Build for production with `npm run build`.

## How it was built and tested

The initial interface was generated with Bolt, then iterated and verified by hand. The parser was stress-tested with 100+ line adversarial inputs covering duplicates, negations, mixed sentences, very long lines and URLs, unicode and RTL text, and XSS and injection strings. This surfaced and fixed several real bugs, including keyword conflicts, URL corruption, marker stripping and dedupe edge cases. The Haunting days feature was verified with simulated blocker ages, storage corruption, record pruning and a 320px layout check.

## Known limitations

- Classification is keyword-based, not AI-based, so mixed sentences such as "fixed X but waiting on Y" are placed in a single section.
- Blocker history is stored per browser and device, so it does not sync across devices.

## Roadmap

- Split mixed sentences on "but" and "however" and sort each half separately
- Daily history and weekly recap
- Shareable standup image card