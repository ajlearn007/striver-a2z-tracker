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

## Run locally

Double-click `index.html`, or serve the folder:

```sh
cd striver-a2z-tracker
python -m http.server 8000
# open http://localhost:8000
```

## Deploy for free (pick one)

**GitHub Pages**
1. Create a new public repo (e.g. `a2z-dsa-tracker`) and upload all files from this folder (`index.html`, `styles.css`, `app.js`, `data.js`, `favicon.svg`, `.nojekyll`).
2. Repo → **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)` → Save**.
3. Your link: `https://<your-username>.github.io/a2z-dsa-tracker/`.

**Netlify / Cloudflare Pages / Vercel**
- Drag-and-drop this folder onto [app.netlify.com/drop](https://app.netlify.com/drop), or connect the GitHub repo. No build command, publish directory = root.

Each visitor gets their own private progress stored in their browser; nothing is shared between users.

## LinkedIn post draft

> I built a free tracker to stay consistent with Striver's A2Z DSA Sheet 💻
>
> 402 problems, 19 modules, in the exact sheet order — with one-click checkmarks, a "Solve Next" focus mode that moves you to the next problem automatically, personal notes, revision stars, daily goals, and a shareable progress card.
>
> No login, no paywall, everything saved locally in your browser.
>
> Would love for anyone preparing for interviews to give it a try and share feedback! 🔗 [your live link]
>
> #DSA #LeetCode #StriverA2Z #TakeUForward #CodingInterview #BuildInPublic

## Credits & disclaimer

Problem list, ordering, and selections are the work of **Striver (Raj Vikramaditya) / takeUforward** — visit [takeuforward.org](https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet) for the original sheet and video solutions. Problems belong to their respective platforms (LeetCode, GeeksforGeeks, takeUforward). This is an independent, unofficial tracker and is not affiliated with or endorsed by takeUforward.
