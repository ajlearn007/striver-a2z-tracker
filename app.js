/* ============================================================
   A2Z DSA Tracker — app logic
   Data: window.A2Z_DATA (data.js), 402 verified Striver A2Z problems
   ============================================================ */
(() => {
  'use strict';

  const DATA = window.A2Z_DATA;
  if (!DATA || !Array.isArray(DATA.problems)) {
    document.body.innerHTML = '<div style="padding:40px;font:16px system-ui">Could not load the problem dataset. Make sure <code>data.js</code> is next to <code>index.html</code>.</div>';
    return;
  }

  const PROBLEMS = DATA.problems;
  const STEPS = DATA.meta.steps;
  const TOTAL = PROBLEMS.length;
  const STORAGE_KEY = 'a2z_dsa_tracker_v1';
  const RING_CIRCUMFERENCE = 2 * Math.PI * 74;
  const byId = new Map(PROBLEMS.map(p => [p.id, p]));

  const ICONS = {
    check: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    external: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M11 4h5v5M16 4l-7 7M14 11.5v3a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 4 14.5v-7A1.5 1.5 0 0 1 5.5 6h3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.6"/><path d="M8.3 7.1l5 2.9-5 2.9V7.1z" fill="currentColor"/></svg>',
    book: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H16v13H5.5A1.5 1.5 0 0 0 4 17.5v-13zM4 15.5h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    star: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2.8l2.2 4.5 4.9.7-3.5 3.4.8 4.9L10 14.2l-4.4 2.1.8-4.9L3 8l4.9-.7L10 2.8z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    note: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 3.5h7l3 3v10H5v-13zM12 3.5v3h3M7.5 10h5M7.5 13h3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arrow: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h12m0 0l-4.5-4.5M16 10l-4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chevron: '<svg class="module-chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 7.5l5 5 5-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    sun: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="3.5" stroke="currentColor" stroke-width="1.7"/><path d="M10 2v2m0 12v2M2 10h2m12 0h2M4.3 4.3l1.4 1.4m8.6 8.6l1.4 1.4m0-11.4l-1.4 1.4M5.7 14.3l-1.4 1.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    moon: '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M16.5 12.7A6.8 6.8 0 0 1 7.3 3.5a6.8 6.8 0 1 0 9.2 9.2z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>'
  };

  /* ---------------- state ---------------- */
  function freshState() {
    return {
      solved: {},     // id -> { date: 'YYYY-MM-DD', ts: number }
      starred: {},    // id -> true
      notes: {},      // id -> string
      dailyGoal: 3,
      theme: 'dark',
      focusId: null,
      shareName: '',
      collapsed: {}   // step number -> true
    };
  }

  function loadState() {
    const base = freshState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      // Sanitize solved entries against known problem ids
      if (parsed.solved && typeof parsed.solved === 'object') {
        for (const [id, val] of Object.entries(parsed.solved)) {
          if (!byId.has(id)) continue;
          const date = val && typeof val.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.date)
            ? val.date : todayKey();
          base.solved[id] = { date, ts: Number(val && val.ts) || Date.now() };
        }
      }
      if (parsed.starred && typeof parsed.starred === 'object') {
        for (const id of Object.keys(parsed.starred)) if (byId.has(id) && parsed.starred[id]) base.starred[id] = true;
      }
      if (parsed.notes && typeof parsed.notes === 'object') {
        for (const [id, note] of Object.entries(parsed.notes)) {
          if (byId.has(id) && typeof note === 'string' && note.trim()) base.notes[id] = note;
        }
      }
      if (Number.isFinite(parsed.dailyGoal)) base.dailyGoal = Math.min(30, Math.max(1, Math.round(parsed.dailyGoal)));
      if (parsed.theme === 'light' || parsed.theme === 'dark') base.theme = parsed.theme;
      if (parsed.focusId && byId.has(parsed.focusId)) base.focusId = parsed.focusId;
      if (typeof parsed.shareName === 'string') base.shareName = parsed.shareName.slice(0, 60);
      if (parsed.collapsed && typeof parsed.collapsed === 'object') {
        for (const [k, v] of Object.entries(parsed.collapsed)) if (v) base.collapsed[k] = true;
      }
    } catch (err) {
      console.warn('Could not read saved progress; starting fresh.', err);
    }
    return base;
  }

  let state = loadState();
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (err) { toast('Storage full or blocked — export a backup!'); }
  }

  /* ---------------- helpers ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }
  function safeUrl(u) {
    return typeof u === 'string' && /^https?:\/\//i.test(u) ? u : '#';
  }
  function dateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  function todayKey() { return dateKey(new Date()); }
  function platformName(p) {
    return { leetcode: 'LeetCode', gfg: 'GeeksforGeeks', takeuforward: 'takeUforward' }[p] || 'Practice';
  }
  function badgeClass(v) {
    return ['Easy', 'Medium', 'Hard'].includes(v) ? v.toLowerCase() : '';
  }
  function displayDiff(p) {
    return p.difficulty || (p.tier ? p.tier[0].toUpperCase() + p.tier.slice(1) : '—');
  }
  function isSolved(id) { return Boolean(state.solved[id]); }
  function solvedCountOf(list) { return list.reduce((n, p) => n + (isSolved(p.id) ? 1 : 0), 0); }
  function moduleProblems(step) { return PROBLEMS.filter(p => p.step === step); }

  function getHistory() {
    const h = {};
    for (const item of Object.values(state.solved)) h[item.date] = (h[item.date] || 0) + 1;
    return h;
  }
  function getStreak(history) {
    let streak = 0;
    const d = new Date();
    if (!history[dateKey(d)]) d.setDate(d.getDate() - 1); // grace for today
    while (history[dateKey(d)] > 0) {
      streak++;
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }
  function getStats() {
    const difficultyTotals = { Easy: 0, Medium: 0, Hard: 0 };
    const difficultySolved = { Easy: 0, Medium: 0, Hard: 0 };
    const platformTotals = {}, platformSolved = {}, stepTotals = {}, stepSolved = {};
    for (const p of PROBLEMS) {
      if (difficultyTotals[p.difficulty] !== undefined) difficultyTotals[p.difficulty]++;
      platformTotals[p.platform] = (platformTotals[p.platform] || 0) + 1;
      stepTotals[p.step] = (stepTotals[p.step] || 0) + 1;
      if (isSolved(p.id)) {
        if (difficultySolved[p.difficulty] !== undefined) difficultySolved[p.difficulty]++;
        platformSolved[p.platform] = (platformSolved[p.platform] || 0) + 1;
        stepSolved[p.step] = (stepSolved[p.step] || 0) + 1;
      }
    }
    const history = getHistory();
    return {
      solved: Object.keys(state.solved).length,
      total: TOTAL,
      pct: Math.round((Object.keys(state.solved).length / TOTAL) * 100),
      difficultyTotals, difficultySolved,
      platformTotals, platformSolved,
      stepTotals, stepSolved,
      history,
      today: history[todayKey()] || 0,
      streak: getStreak(history),
      starred: Object.keys(state.starred).length,
      notes: Object.keys(state.notes).length
    };
  }

  let toastTimer;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  function setView(view) {
    document.querySelectorAll('.tab').forEach(t => {
      const active = t.dataset.view === view;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    if (view === 'progress') renderAnalytics();
    if (view === 'solve') renderFocus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------------- toggle solved / star / focus ---------------- */
  function toggleSolved(id) {
    const name = byId.get(id) ? byId.get(id).title : '';
    if (state.solved[id]) {
      delete state.solved[id];
      toast('Marked unsolved: ' + name);
    } else {
      state.solved[id] = { date: todayKey(), ts: Date.now() };
      toast('Solved! ✓ ' + name);
    }
    save();
    renderAll();
  }

  function toggleStar(id) {
    if (state.starred[id]) { delete state.starred[id]; toast('Removed from revision list'); }
    else { state.starred[id] = true; toast('Starred for revision ★'); }
    save();
    renderAll();
  }

  function nextUnsolved(fromOrder = 0, wrap = true) {
    let p = PROBLEMS.find(x => x.order > fromOrder && !isSolved(x.id));
    if (!p && wrap) p = PROBLEMS.find(x => !isSolved(x.id));
    return p || null;
  }
  function currentFocusProblem() {
    if (state.focusId && byId.has(state.focusId)) return byId.get(state.focusId);
    return nextUnsolved(0, false) || PROBLEMS[PROBLEMS.length - 1];
  }
  function setFocus(id, switchView = true) {
    if (!byId.has(id)) return;
    state.focusId = id;
    save();
    renderFocus();
    if (switchView) setView('solve');
  }

  /* ---------------- render: hero ---------------- */
  function renderHero() {
    const s = getStats();
    document.getElementById('hero-pct').textContent = s.pct + '%';
    document.getElementById('hero-count').textContent = `${s.solved} / ${s.total}`;
    const ring = document.getElementById('ring-fill');
    ring.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - s.pct / 100));
    document.getElementById('tab-count').textContent = String(s.total);

    const goalBox = document.getElementById('daily-goal-box');
    const goalDone = s.today >= state.dailyGoal;
    goalBox.className = 'daily-goal' + (goalDone ? ' done' : '');
    goalBox.innerHTML = goalDone
      ? `Daily goal crushed! ${s.today} solved today 🎉`
      : `Today: <strong>${s.today} / ${state.dailyGoal}</strong> daily goal`;

    document.getElementById('stat-grid').innerHTML = `
      <div class="stat"><div class="stat-label">Problems Solved</div><div class="stat-value">${s.solved}<span style="font-size:13px;color:var(--text-3)"> / ${s.total}</span></div><div class="stat-sub">${s.total - s.solved} left to go</div></div>
      <div class="stat"><div class="stat-label">Easy / Medium / Hard</div><div class="stat-value easy">${s.difficultySolved.Easy}<span style="color:var(--text-3)"> · </span><span style="color:var(--amber)">${s.difficultySolved.Medium}</span><span style="color:var(--text-3)"> · </span><span style="color:var(--red)">${s.difficultySolved.Hard}</span></div><div class="stat-sub">of ${s.difficultyTotals.Easy} / ${s.difficultyTotals.Medium} / ${s.difficultyTotals.Hard}</div></div>
      <div class="stat"><div class="stat-label">Day Streak</div><div class="stat-value streak">${s.streak} ${s.streak === 1 ? 'day' : 'days'}</div><div class="stat-sub">${s.today > 0 ? 'Solved today ✓' : 'Solve one today to keep it'}</div></div>
      <div class="stat"><div class="stat-label">Revision Queue</div><div class="stat-value" style="color:var(--amber)">${s.starred}</div><div class="stat-sub">${s.notes} personal notes saved</div></div>`;

    const continueBtn = document.getElementById('btn-continue');
    const nxt = nextUnsolved(0, false);
    continueBtn.innerHTML = nxt ? `Continue Solving <span aria-hidden="true">→</span>` : `Review Completed Sheet <span aria-hidden="true">→</span>`;
  }

  /* ---------------- render: focus view ---------------- */
  function renderFocus() {
    const box = document.getElementById('focus-container');
    const p = currentFocusProblem();
    const s = getStats();
    const modTotal = s.stepTotals[p.step] || 0;
    const modDone = s.stepSolved[p.step] || 0;
    const solved = isSolved(p.id);
    const starred = Boolean(state.starred[p.id]);
    const note = state.notes[p.id] || '';
    const prev = PROBLEMS[p.order - 2] || null;
    const next = PROBLEMS[p.order] || null;
    const nxtUnsolved = nextUnsolved(p.order, false);

    const links = [];
    links.push(`<a class="resource-link primary" href="${safeUrl(p.url)}" target="_blank" rel="noopener noreferrer">${ICONS.external} Solve on ${esc(platformName(p.platform))}</a>`);
    if (p.video) links.push(`<a class="resource-link video" href="${safeUrl(p.video)}" target="_blank" rel="noopener noreferrer">${ICONS.play} Video Solution${p.duration ? ' · ' + esc(p.duration) : ''}</a>`);
    if (p.article) links.push(`<a class="resource-link article" href="${safeUrl(p.article)}" target="_blank" rel="noopener noreferrer">${ICONS.book} Editorial / Article</a>`);
    (p.altUrls || []).forEach(a => {
      links.push(`<a class="resource-link alt" href="${safeUrl(a.url)}" target="_blank" rel="noopener noreferrer">${ICONS.external} ${esc(platformName(a.platform))} alternate</a>`);
    });

    box.innerHTML = `
      <div class="card focus-card">
        <div class="focus-top">
          <div class="focus-breadcrumbs">
            <span class="focus-num">#${p.order} / ${TOTAL}</span>
            <span>·</span><span>Step ${p.step}</span>
            <span>·</span><span>${esc(p.stepTitle)}</span>
            ${p.topic ? `<span>·</span><span>${esc(p.topic)}</span>` : ''}
          </div>
          <div class="focus-module-progress">Module: <strong>${modDone}/${modTotal}</strong></div>
        </div>
        <h2 class="focus-title">${esc(p.title)}</h2>
        <div class="badge-row">
          <span class="badge ${badgeClass(p.difficulty)}">${esc(displayDiff(p))}</span>
          <span class="badge ${esc(p.platform)}">${esc(platformName(p.platform))}</span>
          ${p.tier ? `<span class="badge">${esc(p.tier[0].toUpperCase() + p.tier.slice(1))} tier</span>` : ''}
          ${p.premium ? '<span class="badge premium">LeetCode Premium</span>' : ''}
          ${solved ? '<span class="badge solved-badge">✓ Solved</span>' : ''}
          ${starred ? '<span class="badge" style="color:var(--amber);border-color:rgba(251,191,36,.35);background:var(--amber-soft)">★ Revision</span>' : ''}
        </div>
        <div class="link-grid">${links.join('')}</div>
        <div class="focus-divider"></div>
        <div class="notes-label"><span>Personal notes / approach</span><span>Autosaved on this device</span></div>
        <textarea class="notes-input" id="focus-notes" placeholder="Jot down your approach, complexity, or a trick to remember…">${esc(note)}</textarea>
        <div class="focus-actions">
          <button class="btn btn-solve ${solved ? 'undo' : ''}" id="btn-mark-solved">${solved ? '✓ Solved — Undo' : '✓ Mark Solved & Next Problem'}</button>
          <button class="btn btn-star ${starred ? 'active' : ''}" id="btn-focus-star">${starred ? '★ Starred' : '☆ Star for revision'}</button>
          <div class="focus-spacer"></div>
          ${nxtUnsolved ? `<button class="btn btn-subtle" id="btn-skip-unsolved">Skip to next unsolved →</button>` : ''}
        </div>
      </div>
      <div class="focus-nav">
        <div class="focus-nav-group">
          <button class="btn btn-subtle" id="btn-prev" ${prev ? '' : 'disabled'}>← Previous</button>
          <button class="btn btn-subtle" id="btn-next" ${next ? '' : 'disabled'}>Next →</button>
        </div>
        <div class="focus-nav-group">
          ${nxtUnsolved ? `<button class="text-btn" id="btn-jump-unsolved">Jump to #${nxtUnsolved.order} (first unsolved)</button>` : ''}
          <button class="text-btn" id="btn-open-sheet">View full sheet</button>
        </div>
      </div>
      <div class="kbd-hints">
        <span><kbd>Space</kbd> mark solved & next</span>
        <span><kbd>O</kbd> open problem</span>
        <span><kbd>S</kbd> star</span>
        <span><kbd>←</kbd><kbd>→</kbd> move</span>
        <span><kbd>N</kbd> next unsolved</span>
      </div>`;

    document.getElementById('btn-mark-solved').addEventListener('click', () => {
      const wasSolved = isSolved(p.id);
      toggleSolved(p.id);
      if (!wasSolved) {
        const nextProblem = nextUnsolved(p.order, false);
        if (nextProblem) setFocus(nextProblem.id, false);
      }
    });
    document.getElementById('btn-focus-star').addEventListener('click', () => toggleStar(p.id));
    const notesEl = document.getElementById('focus-notes');
    notesEl.addEventListener('input', () => {
      if (notesEl.value.trim()) state.notes[p.id] = notesEl.value;
      else delete state.notes[p.id];
      save();
    });
    if (prev) document.getElementById('btn-prev').addEventListener('click', () => setFocus(prev.id, false));
    if (next) document.getElementById('btn-next').addEventListener('click', () => setFocus(next.id, false));
    if (nxtUnsolved) {
      document.getElementById('btn-skip-unsolved').addEventListener('click', () => setFocus(nxtUnsolved.id, false));
      document.getElementById('btn-jump-unsolved').addEventListener('click', () => setFocus(nxtUnsolved.id, false));
    }
    document.getElementById('btn-open-sheet').addEventListener('click', () => setView('sheet'));
  }

  /* ---------------- render: sheet ---------------- */
  const filters = { q: '', module: '', difficulty: '', status: '', platform: '', tier: '' };

  function initFilterOptions() {
    const sel = document.getElementById('filter-module');
    STEPS.forEach(s => {
      const opt = document.createElement('option');
      opt.value = String(s.n);
      opt.textContent = `${s.n}. ${s.title} (${s.count})`;
      sel.appendChild(opt);
    });
  }

  function matches(p) {
    if (filters.module && String(p.step) !== filters.module) return false;
    if (filters.difficulty && p.difficulty !== filters.difficulty) return false;
    if (filters.platform && p.platform !== filters.platform) return false;
    if (filters.tier && p.tier !== filters.tier) return false;
    if (filters.status === 'solved' && !isSolved(p.id)) return false;
    if (filters.status === 'unsolved' && isSolved(p.id)) return false;
    if (filters.status === 'starred' && !state.starred[p.id]) return false;
    if (filters.status === 'notes' && !state.notes[p.id]) return false;
    if (filters.q) {
      const q = filters.q.toLowerCase();
      const hay = `${p.title} ${p.topic} ${p.stepTitle} ${p.difficulty} ${platformName(p.platform)} ${p.order}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function renderSheet() {
    const shown = PROBLEMS.filter(matches);
    document.getElementById('results-meta').textContent =
      `Showing ${shown.length} of ${TOTAL} problems · ${solvedCountOf(shown)} solved in this view`;

    const groups = new Map();
    shown.forEach(p => {
      if (!groups.has(p.step)) groups.set(p.step, []);
      groups.get(p.step).push(p);
    });

    const container = document.getElementById('sheet-container');
    if (!shown.length) {
      container.innerHTML = `<div class="card empty-state"><h3>No problems match your filters</h3><p>Try clearing the search or resetting the filters.</p><button class="btn btn-subtle" id="empty-reset">Reset filters</button></div>`;
      document.getElementById('empty-reset').addEventListener('click', clearFilters);
      return;
    }

    let html = '';
    for (const step of STEPS) {
      const items = groups.get(step.n);
      if (!items) continue;
      const done = solvedCountOf(items);
      const collapsed = Boolean(state.collapsed[step.n]);
      html += `<div class="card module-group ${collapsed ? 'collapsed' : ''}" data-step="${step.n}">
        <button class="module-head" data-toggle-step="${step.n}" aria-expanded="${!collapsed}">
          ${ICONS.chevron}
          <div class="module-info"><div class="module-title"><span class="module-step">${String(step.n).padStart(2, '0')}</span>${esc(step.title)}</div></div>
          <div class="module-bar"><div class="module-bar-fill" style="width:${Math.round(done / items.length * 100)}%"></div></div>
          <div class="module-progress-text">${done} / ${items.length}</div>
        </button>
        <div class="module-rows">${items.map(rowHtml).join('')}</div>
      </div>`;
    }
    container.innerHTML = html;

    container.querySelectorAll('[data-toggle-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        const step = btn.dataset.toggleStep;
        if (state.collapsed[step]) delete state.collapsed[step]; else state.collapsed[step] = true;
        save();
        btn.closest('.module-group').classList.toggle('collapsed', Boolean(state.collapsed[step]));
        btn.setAttribute('aria-expanded', String(!state.collapsed[step]));
      });
    });
    container.querySelectorAll('[data-check]').forEach(btn => btn.addEventListener('click', () => toggleSolved(btn.dataset.check)));
    container.querySelectorAll('[data-star]').forEach(btn => btn.addEventListener('click', () => toggleStar(btn.dataset.star)));
    container.querySelectorAll('[data-note]').forEach(btn => btn.addEventListener('click', () => openNotesModal(btn.dataset.note)));
    container.querySelectorAll('[data-go]').forEach(btn => btn.addEventListener('click', () => setFocus(btn.dataset.go)));
  }

  function rowHtml(p) {
    const solved = isSolved(p.id);
    const starred = Boolean(state.starred[p.id]);
    const hasNotes = Boolean(state.notes[p.id]);
    return `<div class="problem-row ${solved ? 'is-solved' : ''}">
      <button class="check-btn ${solved ? 'checked' : ''}" data-check="${p.id}" aria-label="${solved ? 'Mark unsolved' : 'Mark solved'}: ${esc(p.title)}" title="${solved ? 'Mark unsolved' : 'Mark solved'}">${ICONS.check}</button>
      <span class="row-order">${p.order}</span>
      <div class="problem-main">
        <a class="problem-name" href="${safeUrl(p.url)}" target="_blank" rel="noopener noreferrer" title="${esc(p.title)}">${esc(p.title)} ${p.premium ? '<span class="row-badge premium">PRO</span>' : ''}</a>
        <div class="problem-meta">
          <span class="row-badge ${badgeClass(p.difficulty)}">${esc(displayDiff(p))}</span>
          <span class="row-badge ${esc(p.platform)}">${esc(platformName(p.platform))}</span>
          ${p.topic ? `<span class="topic-tag">${esc(p.topic)}</span>` : ''}
        </div>
      </div>
      <div class="row-actions">
        <button class="row-icon ${starred ? 'starred' : ''}" data-star="${p.id}" title="${starred ? 'Remove revision star' : 'Star for revision'}" aria-label="Star for revision">${ICONS.star}</button>
        <button class="row-icon ${hasNotes ? 'has-notes' : ''}" data-note="${p.id}" title="Personal notes" aria-label="Personal notes">${ICONS.note}</button>
        ${p.video ? `<a class="row-icon video-link" href="${safeUrl(p.video)}" target="_blank" rel="noopener noreferrer" title="Video solution">${ICONS.play}</a>` : ''}
        ${p.article ? `<a class="row-icon article-link" href="${safeUrl(p.article)}" target="_blank" rel="noopener noreferrer" title="Article / editorial">${ICONS.book}</a>` : ''}
        <button class="row-icon go-btn" data-go="${p.id}" title="Open in Solve mode" aria-label="Open in Solve mode">${ICONS.arrow}</button>
      </div>
    </div>`;
  }

  function clearFilters() {
    filters.q = ''; filters.module = ''; filters.difficulty = ''; filters.status = ''; filters.platform = ''; filters.tier = '';
    document.getElementById('search-input').value = '';
    ['filter-module', 'filter-difficulty', 'filter-status', 'filter-platform', 'filter-tier'].forEach(id => document.getElementById(id).value = '');
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    renderSheet();
  }

  /* ---------------- render: analytics ---------------- */
  function renderAnalytics() {
    const s = getStats();
    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      last7.push({ key: dateKey(d), label: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()], count: s.history[dateKey(d)] || 0 });
    }
    const maxCount = Math.max(1, ...last7.map(x => x.count));
    const recent = Object.entries(state.solved).sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0)).slice(0, 8);

    document.getElementById('analytics-container').innerHTML = `
      <div class="analytics-grid">
        <div class="card panel">
          <h2>Difficulty Breakdown</h2><p class="panel-sub">How far you've come at each level</p>
          <div class="diff-list">${['Easy', 'Medium', 'Hard'].map(d => {
            const tot = s.difficultyTotals[d], done = s.difficultySolved[d];
            return `<div><div class="diff-row-top"><span>${d}</span><span>${done} / ${tot} · ${tot ? Math.round(done / tot * 100) : 0}%</span></div>
              <div class="bar-track"><div class="bar-fill ${d.toLowerCase()}" style="width:${tot ? Math.round(done / tot * 100) : 0}%"></div></div></div>`;
          }).join('')}
          </div>
          <div class="focus-divider"></div>
          <h2>By Practice Platform</h2><p class="panel-sub">Where the sheet's problems are hosted</p>
          <div class="diff-list">${['leetcode', 'gfg', 'takeuforward'].map(k => {
            const tot = s.platformTotals[k] || 0, done = s.platformSolved[k] || 0;
            return `<div><div class="diff-row-top"><span>${esc(platformName(k))}</span><span>${done} / ${tot}</span></div>
              <div class="bar-track"><div class="bar-fill accent" style="width:${tot ? Math.round(done / tot * 100) : 0}%"></div></div></div>`;
          }).join('')}</div>
        </div>
        <div class="card panel">
          <h2>Module Progress</h2><p class="panel-sub">Click a module to jump to it in the full sheet</p>
          <div class="module-progress-list">${STEPS.map(st => {
            const tot = s.stepTotals[st.n] || 0, done = s.stepSolved[st.n] || 0;
            return `<div class="mp-row" data-mp-step="${st.n}"><div class="mp-top"><span class="mp-title">${String(st.n).padStart(2,'0')}. ${esc(st.title)}</span><span class="mp-count">${done}/${tot}</span></div>
              <div class="bar-track"><div class="bar-fill accent" style="width:${tot ? Math.round(done / tot * 100) : 0}%"></div></div></div>`;
          }).join('')}</div>
        </div>
        <div class="card panel">
          <h2>Last 7 Days</h2><p class="panel-sub">${s.streak} day streak · ${s.today} solved today · daily goal ${state.dailyGoal}</p>
          <div class="activity-chart">${last7.map(x => `
            <div class="activity-col"><div class="activity-val">${x.count || ''}</div>
              <div class="activity-bar ${x.count ? '' : 'zero'}" style="height:${x.count ? Math.max(10, Math.round(x.count / maxCount * 95)) : 4}px" title="${x.count} solved on ${x.key}"></div>
              <div class="activity-day">${x.label}</div></div>`).join('')}</div>
        </div>
        <div class="card panel">
          <h2>Recently Solved</h2><p class="panel-sub">Your latest checkmarks</p>
          ${recent.length ? `<div class="recent-list">${recent.map(([id, info]) => {
            const p = byId.get(id);
            return `<div class="recent-item"><a href="${safeUrl(p.url)}" target="_blank" rel="noopener noreferrer">#${p.order} ${esc(p.title)}</a><span class="recent-date">${esc(info.date)}</span></div>`;
          }).join('')}</div>` : '<p class="panel-sub">No problems solved yet. Hit “Continue Solving” to start your first one!</p>'}
        </div>
      </div>`;

    document.querySelectorAll('[data-mp-step]').forEach(el => {
      el.addEventListener('click', () => {
        clearFilters();
        filters.module = el.dataset.mpStep;
        document.getElementById('filter-module').value = filters.module;
        setView('sheet');
        renderSheet();
      });
    });
  }

  function renderAll() { renderHero(); renderFocus(); renderSheet(); if (document.getElementById('view-progress').classList.contains('active')) renderAnalytics(); }

  /* ---------------- modals ---------------- */
  const modalRoot = document.getElementById('modal-root');
  function openModal(html, wide = false) {
    modalRoot.innerHTML = `<div class="modal-backdrop" data-backdrop><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div></div>`;
    modalRoot.querySelector('[data-backdrop]').addEventListener('click', e => { if (e.target.hasAttribute('data-backdrop')) closeModal(); });
    modalRoot.querySelector('[data-close]').addEventListener('click', closeModal);
    const firstInput = modalRoot.querySelector('input, textarea, button');
    if (firstInput) firstInput.focus();
  }
  function closeModal() { modalRoot.innerHTML = ''; }

  function openNotesModal(id) {
    const p = byId.get(id);
    if (!p) return;
    openModal(`
      <div class="modal-head"><h2>Notes · #${p.order} ${esc(p.title)}</h2><button class="modal-close" data-close aria-label="Close">×</button></div>
      <p>Saved privately on this device. Great for approaches, edge cases & complexity.</p>
      <textarea class="notes-input" id="modal-notes" style="min-height:140px" placeholder="Write your notes here…">${esc(state.notes[id] || '')}</textarea>
      <div class="modal-actions"><button class="btn btn-primary" id="save-notes">Save notes</button><button class="btn btn-ghost" data-close>Cancel</button></div>`);
    document.getElementById('save-notes').addEventListener('click', () => {
      const val = document.getElementById('modal-notes').value;
      if (val.trim()) state.notes[id] = val; else delete state.notes[id];
      save(); closeModal(); renderAll(); toast('Notes saved');
    });
  }

  function openShortcutsModal() {
    openModal(`
      <div class="modal-head"><h2>Keyboard Shortcuts</h2><button class="modal-close" data-close aria-label="Close">×</button></div>
      <div class="shortcut-list">
        <div class="shortcut-row"><span>Search the full sheet</span><kbd>/</kbd></div>
        <div class="shortcut-row"><span>Mark solved & jump to next problem (Solve view)</span><kbd>Space</kbd></div>
        <div class="shortcut-row"><span>Open current problem in a new tab</span><kbd>O</kbd></div>
        <div class="shortcut-row"><span>Star / unstar for revision</span><kbd>S</kbd></div>
        <div class="shortcut-row"><span>Previous / next problem in order</span><kbd>←</kbd> <kbd>→</kbd></div>
        <div class="shortcut-row"><span>Jump to next unsolved problem</span><kbd>N</kbd></div>
        <div class="shortcut-row"><span>Close a dialog</span><kbd>Esc</kbd></div>
        <div class="shortcut-row"><span>Show this help</span><kbd>?</kbd></div>
      </div>`);
  }

  function openDataModal() {
    openModal(`
      <div class="modal-head"><h2>Your Data & Daily Goal</h2><button class="modal-close" data-close aria-label="Close">×</button></div>
      <div class="data-box"><strong>Private by design</strong><span>Everything lives in this browser's localStorage. Export a backup before switching devices or clearing cache.</span></div>
      <div class="field"><label for="goal-input">Daily goal (problems per day)</label><input id="goal-input" type="number" min="1" max="30" value="${state.dailyGoal}" /></div>
      <div class="modal-actions">
        <button class="btn btn-primary" id="save-goal">Save goal</button>
        <button class="btn btn-ghost" id="btn-export">Export backup (.json)</button>
        <button class="btn btn-ghost" id="btn-import">Import backup</button>
        <input type="file" id="import-file" accept="application/json,.json" style="display:none" />
      </div>
      <div class="focus-divider"></div>
      <div class="data-box" style="border-color:rgba(251,113,133,.25)"><strong>Danger zone</strong><span>Resetting clears all checkmarks, stars and notes on this device.</span></div>
      <button class="btn btn-danger" id="btn-reset">Reset all progress</button>`);

    document.getElementById('save-goal').addEventListener('click', () => {
      const v = parseInt(document.getElementById('goal-input').value, 10);
      if (Number.isFinite(v) && v >= 1 && v <= 30) { state.dailyGoal = v; save(); renderAll(); closeModal(); toast('Daily goal updated'); }
      else toast('Enter a number between 1 and 30');
    });
    document.getElementById('btn-export').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `a2z-progress-${todayKey()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast('Backup downloaded');
    });
    const fileInput = document.getElementById('import-file');
    document.getElementById('btn-import').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || typeof parsed !== 'object' || !parsed.solved) throw new Error('bad format');
          state = loadState(); // start from clean base
          const fresh = freshState();
          for (const [id, val] of Object.entries(parsed.solved || {})) {
            if (byId.has(id)) fresh.solved[id] = { date: /^\d{4}-\d{2}-\d{2}$/.test(val && val.date) ? val.date : todayKey(), ts: Number(val && val.ts) || Date.now() };
          }
          for (const id of Object.keys(parsed.starred || {})) if (byId.has(id) && parsed.starred[id]) fresh.starred[id] = true;
          for (const [id, note] of Object.entries(parsed.notes || {})) if (byId.has(id) && typeof note === 'string') fresh.notes[id] = note;
          if (Number.isFinite(parsed.dailyGoal)) fresh.dailyGoal = Math.min(30, Math.max(1, Math.round(parsed.dailyGoal)));
          if (typeof parsed.shareName === 'string') fresh.shareName = parsed.shareName.slice(0, 60);
          fresh.theme = state.theme;
          state = fresh;
          document.documentElement.dataset.theme = state.theme;
          save(); closeModal(); renderAll();
          toast(`Imported ${Object.keys(state.solved).length} solved problems`);
        } catch (err) { toast('Invalid backup file'); }
      };
      reader.readAsText(file);
    });
    document.getElementById('btn-reset').addEventListener('click', () => {
      if (!confirm('Reset ALL progress, stars, and notes on this device? This cannot be undone.')) return;
      const theme = state.theme;
      state = freshState();
      state.theme = theme;
      save(); closeModal(); renderAll(); toast('Progress reset');
    });
  }

  /* ---------------- share card ---------------- */
  function drawShareCard(canvas, name) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const s = getStats();
    const font = "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0a1424');
    bg.addColorStop(0.55, '#0f1b2d');
    bg.addColorStop(1, '#0b241f');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W - 120, 60, 20, W - 120, 60, 420);
    glow.addColorStop(0, 'rgba(16,185,129,0.22)');
    glow.addColorStop(1, 'rgba(16,185,129,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

    // accent bar
    ctx.fillStyle = '#10b981'; ctx.fillRect(0, 0, 10, H);

    ctx.fillStyle = '#34d399';
    ctx.font = `700 19px ${font}`;
    ctx.fillText("STRIVER'S A2Z DSA SHEET", 74, 84);

    ctx.fillStyle = '#f1f5f9';
    ctx.font = `800 52px ${font}`;
    ctx.fillText(name ? `${name}'s DSA Progress` : 'My DSA Progress', 74, 158);

    ctx.fillStyle = '#94a3b8';
    ctx.font = `500 22px ${font}`;
    ctx.fillText('Tracking one problem at a time with A2Z DSA Tracker', 74, 198);

    // big number
    ctx.fillStyle = '#34d399';
    ctx.font = `800 112px ${font}`;
    ctx.fillText(String(s.solved), 74, 340);
    const numW = ctx.measureText(String(s.solved)).width;
    ctx.fillStyle = '#64748b';
    ctx.font = `700 46px ${font}`;
    ctx.fillText(`/ ${s.total}`, 84 + numW, 340);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = `700 34px ${font}`;
    ctx.fillText(`${s.pct}% complete`, 74, 398);

    // progress bar
    const barX = 74, barY = 430, barW = W - 148, barH = 20;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 10); ctx.fill();
    if (s.pct > 0) {
      const pg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      pg.addColorStop(0, '#10b981'); pg.addColorStop(1, '#38bdf8');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.roundRect(barX, barY, Math.max(barH, barW * s.pct / 100), barH, 10); ctx.fill();
    }

    // stat boxes
    const boxes = [
      ['EASY', `${s.difficultySolved.Easy}/${s.difficultyTotals.Easy}`, '#34d399'],
      ['MEDIUM', `${s.difficultySolved.Medium}/${s.difficultyTotals.Medium}`, '#fbbf24'],
      ['HARD', `${s.difficultySolved.Hard}/${s.difficultyTotals.Hard}`, '#fb7185'],
      ['STREAK', `${s.streak} ${s.streak === 1 ? 'day' : 'days'}`, '#38bdf8']
    ];
    const gap = 16, boxW = (barW - gap * 3) / 4, boxY = 482, boxH = 104;
    boxes.forEach(([label, value, color], i) => {
      const x = barX + i * (boxW + gap);
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.beginPath(); ctx.roundRect(x, boxY, boxW, boxH, 14); ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.16)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(x, boxY, boxW, boxH, 14); ctx.stroke();
      ctx.fillStyle = '#94a3b8'; ctx.font = `700 14px ${font}`;
      ctx.fillText(label, x + 20, boxY + 34);
      ctx.fillStyle = color; ctx.font = `800 30px ${font}`;
      ctx.fillText(value, x + 20, boxY + 76);
    });

    ctx.fillStyle = '#64748b'; ctx.font = `600 16px ${font}`;
    ctx.fillText('A2Z DSA Tracker  ·  Free, private progress tracker for Striver\'s sheet', 74, H - 40);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#34d399'; ctx.font = `700 16px ${font}`;
    ctx.fillText('Made by Anand R Arkasali · fellow SWE', W - 74, H - 40);
    ctx.textAlign = 'left';
  }

  async function openShareModal() {
    openModal(`
      <div class="modal-head"><h2>Share Your Progress</h2><button class="modal-close" data-close aria-label="Close">×</button></div>
      <p>Generate a clean progress card to post on LinkedIn, X, or with friends. Add your name or handle first.</p>
      <div class="field"><label for="share-name">Your name / handle (optional)</label><input id="share-name" maxlength="40" placeholder="e.g. Anand" value="${esc(state.shareName || '')}" /></div>
      <canvas id="share-canvas" class="share-preview" width="1200" height="630"></canvas>
      <div class="field"><label for="share-caption">Ready-to-post LinkedIn caption</label><textarea class="caption" id="share-caption"></textarea></div>
      <div class="modal-actions">
        <button class="btn btn-primary" id="btn-download-card">Download PNG</button>
        <button class="btn btn-ghost" id="btn-copy-caption">Copy caption</button>
      </div>`, true);

    const canvas = document.getElementById('share-canvas');
    const nameInput = document.getElementById('share-name');
    const caption = document.getElementById('share-caption');

    function update() {
      const name = nameInput.value.trim().slice(0, 40);
      state.shareName = name; save();
      drawShareCard(canvas, name);
      const s = getStats();
      caption.value = `${name ? name + ' — ' : ''}I'm working through Striver's A2Z DSA Sheet (402 problems) one problem at a time! 💻\n\n✅ ${s.solved}/${s.total} solved (${s.pct}%)\n🟢 Easy: ${s.difficultySolved.Easy}/${s.difficultyTotals.Easy}  🟡 Medium: ${s.difficultySolved.Medium}/${s.difficultyTotals.Medium}  🔴 Hard: ${s.difficultySolved.Hard}/${s.difficultyTotals.Hard}\n🔥 ${s.streak}-day streak\n\nTracking checkmarks, notes, and daily goals with a simple free tracker. Consistency > intensity. 🚀\n\nBuilt by Anand R Arkasali, fellow SWE\n\n#DSA #LeetCode #StriverA2Z #CodingJourney #TakeUForward`;
    }
    nameInput.addEventListener('input', update);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
    update();

    document.getElementById('btn-download-card').addEventListener('click', () => {
      const a = document.createElement('a');
      a.download = `a2z-progress-${todayKey()}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
      toast('Progress card downloaded!');
    });
    document.getElementById('btn-copy-caption').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(caption.value); toast('Caption copied!'); }
      catch { caption.select(); document.execCommand('copy'); toast('Caption copied!'); }
    });
  }

  /* ---------------- events ---------------- */
  function bindEvents() {
    document.getElementById('btn-theme').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = state.theme;
      document.getElementById('btn-theme').innerHTML = state.theme === 'dark' ? ICONS.sun : ICONS.moon;
      save();
    });
    document.getElementById('btn-theme').innerHTML = state.theme === 'dark' ? ICONS.sun : ICONS.moon;

    document.getElementById('btn-share').addEventListener('click', openShareModal);
    document.getElementById('btn-data').addEventListener('click', openDataModal);
    document.getElementById('btn-help').addEventListener('click', openShortcutsModal);

    document.getElementById('btn-continue').addEventListener('click', () => {
      const p = nextUnsolved(0, false) || currentFocusProblem();
      setFocus(p.id);
    });
    document.getElementById('btn-browse').addEventListener('click', () => setView('sheet'));
    document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => setView(t.dataset.view)));

    // filters
    const bindSelect = (id, key) => document.getElementById(id).addEventListener('change', e => { filters[key] = e.target.value; renderSheet(); });
    bindSelect('filter-module', 'module');
    bindSelect('filter-difficulty', 'difficulty');
    bindSelect('filter-status', 'status');
    bindSelect('filter-platform', 'platform');
    bindSelect('filter-tier', 'tier');
    document.getElementById('search-input').addEventListener('input', e => { filters.q = e.target.value.trim(); renderSheet(); });
    document.getElementById('btn-clear-filters').addEventListener('click', clearFilters);

    document.querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const q = chip.dataset.quick;
        const wasActive = chip.classList.contains('active');
        document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        filters.status = ''; filters.platform = '';
        document.getElementById('filter-status').value = '';
        document.getElementById('filter-platform').value = '';
        if (!wasActive) {
          chip.classList.add('active');
          if (q === 'leetcode') filters.platform = 'leetcode';
          if (q === 'unsolved') filters.status = 'unsolved';
          if (q === 'starred') filters.status = 'starred';
          if (q === 'next') {
            const p = nextUnsolved(0, false);
            if (p) { setFocus(p.id); return; }
            toast('All problems solved! 🎉');
            return;
          }
        }
        document.getElementById('filter-platform').value = filters.platform;
        document.getElementById('filter-status').value = filters.status;
        renderSheet();
      });
    });

    document.getElementById('btn-collapse-all').addEventListener('click', () => {
      STEPS.forEach(st => state.collapsed[st.n] = true); save(); renderSheet();
    });
    document.getElementById('btn-expand-all').addEventListener('click', () => {
      state.collapsed = {}; save(); renderSheet();
    });

    // keyboard shortcuts
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (modalRoot.innerHTML) closeModal(); return; }
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) || document.activeElement.isContentEditable;
      if (e.key === '?' && !typing) { e.preventDefault(); openShortcutsModal(); return; }
      if (e.key === '/' && !typing) {
        e.preventDefault(); setView('sheet');
        document.getElementById('search-input').focus();
        return;
      }
      if (typing || modalRoot.innerHTML) return;
      const solveView = document.getElementById('view-solve').classList.contains('active');
      if (solveView) {
        const p = currentFocusProblem();
        if (e.code === 'Space' || e.key === 'Enter') {
          e.preventDefault();
          const wasSolved = isSolved(p.id);
          toggleSolved(p.id);
          if (!wasSolved) { const nxt = nextUnsolved(p.order, false); if (nxt) setFocus(nxt.id, false); }
        } else if (e.key.toLowerCase() === 'o') {
          e.preventDefault(); window.open(safeUrl(p.url), '_blank', 'noopener,noreferrer');
        } else if (e.key.toLowerCase() === 's') {
          e.preventDefault(); toggleStar(p.id);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault(); const prev = PROBLEMS[p.order - 2]; if (prev) setFocus(prev.id, false);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault(); const next = PROBLEMS[p.order]; if (next) setFocus(next.id, false);
        } else if (e.key.toLowerCase() === 'n') {
          e.preventDefault(); const nxt = nextUnsolved(p.order, false); if (nxt) setFocus(nxt.id, false);
        }
      }
    });
  }

  /* ---------------- boot ---------------- */
  document.documentElement.dataset.theme = state.theme;
  initFilterOptions();
  bindEvents();
  renderAll();
})();
