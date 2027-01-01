# A2Z DSA Tracker

A free, no-signup web app for solving **Striver's A2Z DSA Sheet** — all **402 practice problems** in the official order, with checkmarks, a one-problem-at-a-time focus mode, personal notes, streaks, and a shareable LinkedIn progress card.

## Features

- **402 problems / 19 modules** from Striver's A2Z sheet (232 LeetCode-linked, 88 GeeksforGeeks, 82 takeUforward), with verified problem URLs plus video & article links where available.
- **Checkmark anything** — click the box in the full sheet or hit `Space` in Solve mode; progress saves automatically in `localStorage`.
- **Solve Next (Focus mode)** — one problem at a time, big "Open on LeetCode" button, and "Mark Solved & Next Problem" that automatically advances you to the next unsolved problem.
- **Filters & search** — module, difficulty, status, platform (including **LeetCode only**), tier, starred, notes, and instant text search.
- **Analytics** — overall ring, Easy/Medium/Hard breakdown, per-module progress, 7-day activity bar chart, day streak, daily goal, and recently solved list.
- **Revision queue & notes** — star problems to revisit, write approach/complexity notes per problem.
- **Share Progress** — generates a 1200×630 PNG card plus a ready-to-post LinkedIn caption.
- **Backup / Restore** — export and import your progress as JSON; works offline and on any static host.

No backend, no account, no build step, no external dependencies (only an optional Google Font with system fallback).

**Netlify access**
- https://stiver-code-practice.netlify.app/

## Credits & disclaimer

Problem list, ordering, and selections are the work of **Striver (Raj Vikramaditya) / takeUforward** — visit [takeuforward.org](https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet) for the original sheet and video solutions. Problems belong to their respective platforms (LeetCode, GeeksforGeeks, takeUforward). This is an independent, unofficial tracker and is not affiliated with or endorsed by takeUforward.
