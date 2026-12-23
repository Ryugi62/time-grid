# Time Grid

A week calendar you can drag, resize and undo with a mouse, a keyboard or taps. React, TypeScript, IndexedDB, no UI library.

**Live:** https://ryugi62.github.io/time-grid/

I made this on 23 December 2026 as a worked example for my Clone Hackathon Round 1 plan. It is my own code and design. It is not a copy of any product and it is not Finale code.

## The idea: a parity ledger

When you rebuild a product, screens that look right can still lose data. [PARITY.md](PARITY.md) has one row for each behavior: what the user does, which file owns it, what data changes, and the journey that proves it. A row is done only when its journey passes. A unit test fails if a row has no journey.

It has already paid off. Journey 1 (drag, then reload at once) failed on the first run: the save had not finished, so the drop was lost. Every screen looked correct. [`journal.ts`](src/store/journal.ts) is the fix.

Then someone followed row 1 word for word: drag, reload, undo. Undo did nothing, because its history lived only in memory, and the journey had made a second drag before undoing. Now undo survives a reload (in the same tab), and the journey follows the row in order.

While a drag moves, the pointer position stays in a ref and only the preview in [`DragLayer.tsx`](src/ui/DragLayer.tsx) renders. The grid renders at the start and at the drop. [`render.spec.ts`](tests/journeys/render.spec.ts) checks that.

## Structure

```
src/domain/   pure rules: snapping, overlap columns, drag states, undo history
src/store/    IndexedDB, the pending journal and saved undo, one hook that saves or rolls back
src/ui/       grid, event, sheet, and the pointer and URL hooks
tests/unit/   the rules, and the check on the ledger
tests/journeys/   one browser journey per ledger row, a render check and a check of the marks, the sheet, the phone week strip and where undo lands, at 1440, 768 and 390, in Chromium and WebKit
```

`domain` imports nothing from the other two folders.

## Run it

```bash
npm install
npm run dev
npm test                                  # unit tests
npx playwright install chromium webkit
npm run build && npm run journeys         # browser journeys
```

Every journey also fails on a console error or on sideways page scroll.

## Known limits

- Touch dragging (hold, then move) is covered by unit tests, not yet on a real phone.
- Left and right arrows change the day only where fewer than seven days fit. At 1024px and wider the whole week is visible, so nothing moves.
- Near an edge the grid does not scroll by itself during a drag.
- There is no offline notice.
- Two open tabs do not sync. No repeating events, no time zones.

## AI disclosure

Claude Code (Anthropic) wrote the code, the tests and this README, working for me and to my direction. No source, CSS or assets came from another product.

MIT licensed.
