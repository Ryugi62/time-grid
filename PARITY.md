# Parity ledger

One row for each behavior of the product being rebuilt. A row is done only when its journey passes, and a journey has to cross a save, a reload or an undo wherever the behavior can lose something. `tests/unit/parity.test.ts` fails if a row has no journey or names a file that does not exist.

| # | What the user does | Owner | Data that changes | Journey |
|---|---|---|---|---|
| 1 | Drags an event to a new time | `ui/useDrag.ts` `domain/event.ts` | start, end | drag, reload, undo, reload |
| 2 | Drags an event to another day | `ui/TimeGrid.tsx` | day | drag across a column, then press at once |
| 3 | Presses Escape during a drag | `domain/drag.ts` | nothing | drag, Escape, release |
| 4 | Works with the keyboard only | `ui/TimeGrid.tsx` `domain/history.ts` | day, start, end | move, resize, undo, redo, reload |
| 5 | Moves an event with taps only | `ui/EventSheet.tsx` | day, start, end | open, pick a day, step, close |
| 6 | Creates, renames and deletes | `ui/App.tsx` `domain/history.ts` | the whole record | create, rename, delete, undo, reload |
| 7 | Saves while storage is full | `store/useCalendar.ts` `store/db.ts` | nothing | drag, failed write, rollback, message |
| 8 | Reloads or goes back | `ui/useView.ts` | day in the URL | next day, reload, back |
