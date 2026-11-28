/* =====================================================================
   KOLEJ RASIKH — SHARED SAVE SYSTEM ("the filing cabinet")
   ---------------------------------------------------------------------
   Every page loads this one file. It keeps the pupil's name, progress,
   scores and badges in ONE place, so all pages can see them.

   Works when every page is hosted on the same GitHub Pages site and
   embedded in Google Sites with  Insert → Embed → By URL.

   ✏️  YOU ONLY EVER EDIT THE "SETTINGS" BLOCK BELOW.
   ===================================================================== */
(function () {
'use strict';

const SETTINGS = {
  /* Step 5 (later): paste your Google Apps Script web app link here
     to send scores to your Google Sheet. Leave '' to keep everything
     on the pupil's device only. */
  sheetUrl: 'https://script.google.com/macros/s/AKfycbzGo2nw3z3yTfN3Er7mUQnuUARYWYJ4TDcLvurjVk1idtxr-9RCdH7mLZzpeOtnkvm9ag/exec',

  /* Links to your Google Sites pages, used by every "Next stop" button.
     Copy each page's address from your published Google Site.
     Leave '' for pages you have not made yet. */
  pages: {
    intro:      'https://sites.google.com/moe-dl.edu.my/pipah23/main-gate',          // Main Gate (intro)
    admissions: 'https://sites.google.com/moe-dl.edu.my/pipah23/admissions-office',  // Admissions Office (profiles)
    academic:   'https://sites.google.com/moe-dl.edu.my/pipah23/academic-office',    // Academic Office (subject info)
    campus:     'https://sites.google.com/moe-dl.edu.my/pipah23/campus',             // Campus (topics map)
    town:       'https://sites.google.com/moe-dl.edu.my/pipah23/campus/rasikh-town',       // 4.1
    knowledge:  'https://sites.google.com/moe-dl.edu.my/pipah23/campus/knowledge-hall',    // 4.2
    screening:  'https://sites.google.com/moe-dl.edu.my/pipah23/campus/screening-room',    // 4.3
    interview:  'https://sites.google.com/moe-dl.edu.my/pipah23/campus/interview-chamber', // 4.4
    records:    'https://sites.google.com/moe-dl.edu.my/pipah23/student-records',    // Student Records (dashboard)
    feedback:   'https://sites.google.com/moe-dl.edu.my/pipah23/suggestion-box',     // Suggestion Box (feedback)
    archives:   'https://sites.google.com/moe-dl.edu.my/pipah23/archives'            // Archives (references)
  }
};

/* ---------------------------------------------------------------------
   The gold path, in Handbook order. (No need to edit.)
   skill = what the page mainly practises, used by Student Records.
   --------------------------------------------------------------------- */
const PATH = [
  { id: 'intro',      title: 'Main Gate',          icon: '🏰', step: 1, stage: 'Arrival',    skill: null },
  { id: 'admissions', title: 'Admissions Office',  icon: '🎓', step: 2, stage: 'Enrolment',  skill: null },
  { id: 'academic',   title: 'Academic Office',    icon: '📜', step: 3, stage: 'Subject',    skill: null },
  { id: 'campus',     title: 'Campus',             icon: '🗺️', step: 4, stage: 'Topics',     skill: null },
  { id: 'town',       title: 'Rasikh Town',        icon: '🏘️', step: 4, stage: 'Topic 4.1',  skill: 'reading' },
  { id: 'knowledge',  title: 'Knowledge Hall',     icon: '🏛️', step: 4, stage: 'Topic 4.2',  skill: 'writing' },
  { id: 'screening',  title: 'Screening Room',     icon: '🎬', step: 4, stage: 'Topic 4.3',  skill: 'listening' },
  { id: 'interview',  title: 'Interview Chamber',  icon: '🎤', step: 4, stage: 'Topic 4.4',  skill: 'speaking' },
  { id: 'records',    title: 'Student Records',    icon: '📊', step: 5, stage: 'Results',    skill: null },
  { id: 'feedback',   title: 'Suggestion Box',     icon: '💌', step: 6, stage: 'Feedback',   skill: null },
  { id: 'archives',   title: 'Archives',           icon: '📚', step: 7, stage: 'References', skill: null }
];
const SIDE = [];

/* ---------------------------------------------------------------------
   Storage keys (shared with older versions of the pages)
   --------------------------------------------------------------------- */
const K = {
  student:  'kolejRasikh.student',   // the ID card made in the Admissions Office
  guest:    'kolejRasikh.guestName', // a name typed on any page (no card yet)
  progress: 'kolejRasikh.progress',  // scores, visits and badges for every page
  outbox:   'kolejRasikh.outbox'     // results waiting to be sent to the Sheet
};
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const now = () => new Date().toISOString();

function blank() { return { v: 1, pages: {}, badges: [], created: now() }; }
function progress() { const p = read(K.progress); return (p && p.pages) ? p : blank(); }

/* "Nur Aisyah binti Ahmad" → "Nur Aisyah";  "Muhammad Adam Haikal" → "Muhammad" */
function shortName(full) {
  if (!full) return '';
  let n = String(full).trim().split(/\s+(?:bin|binti|bt|bte|a\/l|a\/p|anak)\s+/i)[0];
  const w = n.split(/\s+/);
  return w.length > 2 ? w[0] : n;
}

/* ---------------------------------------------------------------------
   Sending results to the Google Sheet (only if sheetUrl is set).
   Results wait in an outbox if the pupil is offline, and go later.
   Only name, class, card number and scores are sent — never photos.
   --------------------------------------------------------------------- */
function flush() {
  if (!SETTINGS.sheetUrl || !window.fetch) return;
  const box = read(K.outbox) || [];
  if (!box.length) return;
  write(K.outbox, []);
  box.forEach(row => {
    fetch(SETTINGS.sheetUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(row) })
      .catch(() => { const b = read(K.outbox) || []; b.push(row); write(K.outbox, b.slice(-200)); });
  });
}
/* the pupil's name: ID card → typed name → any page that saved a name */
function anyName() {
  const s = read(K.student); if (s && s.nick) return shortName(s.nick);
  const g = read(K.guest); if (g) return g;
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('kolejRasikh.') === 0) { const v = read(k); if (v && typeof v.name === 'string' && v.name.trim()) return v.name.trim().slice(0, 30); } } } catch (e) {}
  return '';
}
let devMem = '';
function deviceId() { let d = read('kolejRasikh.device') || devMem; if (!d) { d = devMem = Math.random().toString(36).slice(2, 10); write('kolejRasikh.device', d); } return d; }
/* the 4 classes (houses) of Kolej Rasikh */
const HOUSES = [
  { id: '6 Arif', em: '🦉', color: '#3f7bd9', light: '#cfe0ff', motto: 'Wise' },
  { id: '6 Bestari', em: '📜', color: '#2c9a5a', light: '#cdf2dc', motto: 'Brilliant' },
  { id: '6 Cendekia', em: '🔭', color: '#8e5bd6', light: '#e6d9ff', motto: 'Scholarly' },
  { id: '6 Dinamik', em: '⚡', color: '#e0614f', light: '#ffd9d2', motto: 'Energetic' }
];
const clsNow = () => { const s = read(K.student) || {}; return s.cls || read('kolejRasikh.cls') || ''; };
/* ask "Which class are you in?" once, when a result is about to be sent without a class */
let asking = false;
function askClass(done) {
  if (asking || !document.body) return; asking = true;
  const o = document.createElement('div');
  o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Which class are you in?');
  o.style.cssText = 'position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(6,12,24,.78);font-family:system-ui,sans-serif';
  o.innerHTML = '<div style="width:min(440px,100%);padding:20px;border-radius:18px;background:#172B49;color:#F7F3E9;border:3px solid #B69A65;box-shadow:0 20px 50px rgba(0,0,0,.5);text-align:center">' +
    '<div style="font:800 21px/1.2 system-ui,sans-serif;color:#E9DFC9">🏫 Which class are you in?</div><div style="margin:6px 0 14px;font:600 14px/1.4 system-ui,sans-serif;opacity:.85">So your score goes to the right class.</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + HOUSES.map(h => '<button type="button" data-c="' + h.id + '" style="min-height:70px;border-radius:14px;border:0;background:' + h.color + ';color:#fff;font:800 18px/1.1 system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.3)"><span style="font-size:26px">' + h.em + '</span><br>' + h.id + '</button>').join('') + '</div>' +
    '<button type="button" data-c="" style="margin-top:12px;background:none;border:0;color:#E9DFC9;opacity:.7;font:600 13px system-ui,sans-serif;text-decoration:underline;cursor:pointer">Skip</button></div>';
  o.addEventListener('click', e => { const b = e.target.closest('button[data-c]'); if (!b) return; if (b.dataset.c) write('kolejRasikh.cls', b.dataset.c); o.remove(); asking = false; done(b.dataset.c); });
  document.body.appendChild(o);
}
function send(row) {
  if (!SETTINGS.sheetUrl) return;
  const full = Object.assign({
    time: now(), name: anyName(), cls: clsNow(), device: deviceId()
  }, row);
  const b = read(K.outbox) || []; b.push(full);
  if (write(K.outbox, b.slice(-200)) && (read(K.outbox) || []).length) {
    if (!full.cls && !read('kolejRasikh.clsAsked')) {
      askClass(c => { write('kolejRasikh.clsAsked', 1); const box = read(K.outbox) || []; box.forEach(r => { if (!r.cls && c) r.cls = c; if (!r.name) r.name = anyName(); }); write(K.outbox, box); flush(); });
      return;
    }
    flush(); return;
  }
  // no storage here (strict embed): send straight away
  if (window.fetch) fetch(SETTINGS.sheetUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(full) }).catch(() => {});
}

/* ---------------------------------------------------------------------
   Public helpers — every page uses these
   --------------------------------------------------------------------- */
/* a small reminder on every page until the pupil has a student card */
function enrolNudge() {
  if (!document.body || document.getElementById('rkEnrol') || read(K.student)) return;
  try { if (sessionStorage.getItem('rkEnrolHide')) return; } catch (e) {}
  const d = document.createElement('div'); d.id = 'rkEnrol';
  d.style.cssText = 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99999;display:flex;align-items:center;gap:8px;max-width:calc(100% - 20px);padding:8px 8px 8px 14px;border-radius:999px;background:linear-gradient(180deg,#ffd27a,#f2a93b);color:#3b1d00;font:800 14px/1.2 system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.35),0 0 0 3px rgba(255,255,255,.35)';
  d.innerHTML = '<span>🪪 Not enrolled yet?</span><a href="#" style="padding:7px 12px;border-radius:999px;background:#172B49;color:#ffd27a;text-decoration:none;white-space:nowrap">Enrol at Admissions ▶</a><button type="button" aria-label="Hide" style="border:0;background:none;color:#3b1d00;font:800 16px system-ui;cursor:pointer;padding:2px 6px">✕</button>';
  d.querySelector('button').onclick = () => { d.remove(); try { sessionStorage.setItem('rkEnrolHide', '1'); } catch (e) {} };
  Rasikh.link(d.querySelector('a'), 'admissions');
  document.body.appendChild(d);
}
const listeners = [];
window.addEventListener('storage', e => { if (e.key && e.key.indexOf('kolejRasikh.') === 0) listeners.forEach(fn => { try { fn(e.key); } catch (x) {} }); });
window.addEventListener('online', flush);

const Rasikh = {
  SETTINGS, PATH, SIDE, shortName,

  /* The pupil ------------------------------------------------------- */
  student() { return read(K.student); },                     // full ID card or null
  name() {                                                   // short friendly name, or ''
    const s = read(K.student);
    return (s && shortName(s.nick)) || read(K.guest) || '';
  },
  fullName() { const s = read(K.student); return (s && s.nick) || read(K.guest) || ''; },
  setName(n) { n = String(n || '').trim().slice(0, 40); if (n) write(K.guest, n); return n; },
  setClass(c) { c = String(c || '').trim().slice(0, 20); if (c) write('kolejRasikh.cls', c); return c; },
  className() { const s = read(K.student); return (s && s.cls) || read('kolejRasikh.cls') || ''; },
  sheet() { return SETTINGS.sheetUrl; },
  /* Suggestion Box: send tap-only survey answers to the Feedback tab */
  feedback(ratings, who) {
    if (!SETTINGS.sheetUrl || !window.fetch) return false;
    const row = { type: 'feedback', name: anyName(), cls: clsNow(), who: who || (read(K.student) ? 'pupil' : 'visitor'), ratings: ratings || {}, comment: '' };
    fetch(SETTINGS.sheetUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(row) }).catch(() => {});
    return true;
  },
  HOUSES,
  house(c) { return HOUSES.find(h => h.id === c) || null; },
  hasCard() { return !!read(K.student); },

  /* Progress -------------------------------------------------------- */
  data() { return progress(); },
  page(id) { return progress().pages[id] || null; },

  visit(id) {                                                // call once when a page opens
    const p = progress(), pg = p.pages[id] || (p.pages[id] = { visits: 0, first: now() });
    pg.visits = (pg.visits || 0) + 1; pg.last = now(); write(K.progress, p);
    if (id !== 'intro' && id !== 'admissions' && id !== 'records' && !read(K.student)) setTimeout(() => enrolNudge(), 1500);
    return pg;
  },

  /* Save a result. score/total are numbers; done = page finished.
     extra = anything else worth keeping (stamps, answers, time …).
     quiet = save on the device only, do not send to the Sheet. */
  record(id, { score = null, total = null, done = false, extra = null, quiet = false } = {}) {
    const p = progress(), pg = p.pages[id] || (p.pages[id] = { visits: 0, first: now() });
    pg.last = now();
    if (score != null && total) {
      pg.score = score; pg.total = total;
      const pct = Math.round(score / total * 100);
      if (pg.best == null || pct > pg.best) pg.best = pct;
      pg.attempts = (pg.attempts || 0) + 1;
    }
    const newlyDone = done && !pg.done;
    if (newlyDone) { pg.done = true; pg.doneAt = now(); }
    if (extra) pg.extra = Object.assign(pg.extra || {}, extra);
    write(K.progress, p);
    const meta = PATH.find(x => x.id === id) || {};
    if (score == null && !newlyDone) quiet = true;          // nothing new worth sending
    if (!quiet) {
      const pct = (score != null && total) ? Math.round(score / total * 100) : null;
      const stars = extra && typeof extra.stars === 'number' ? extra.stars : pct == null ? '' : pct >= 85 ? 3 : pct >= 65 ? 2 : pct >= 40 ? 1 : 0;
      send({ page: id, score: score == null ? '' : score, total: total == null ? '' : total, stars, extra: Object.assign({ done: !!done, skill: meta.skill || '' }, extra || {}) });
    }
    return pg;
  },

  badge(id, label) {                                         // returns true if it is new
    const p = progress();
    if (p.badges.some(b => b.id === id)) return false;
    p.badges.push({ id, label: label || id, at: now() }); write(K.progress, p);
    return true;
  },
  badges() { return progress().badges; },

  /* Summary for Student Records: % done, and average score per skill */
  summary() {
    const p = progress(), steps = PATH.filter(x => x.skill);
    const done = steps.filter(x => p.pages[x.id] && p.pages[x.id].done).length;
    const skills = {};
    PATH.forEach(x => {
      const pg = p.pages[x.id];
      if (!x.skill || !pg || pg.best == null) return;
      (skills[x.skill] = skills[x.skill] || []).push(pg.best);
    });
    Object.keys(skills).forEach(k => { const a = skills[k]; skills[k] = Math.round(a.reduce((s, v) => s + v, 0) / a.length); });
    return { done, of: steps.length, percent: Math.round(done / steps.length * 100), skills, badges: p.badges.length };
  },

  /* Navigation ------------------------------------------------------ */
  info(id) { return PATH.find(x => x.id === id) || SIDE.find(x => x.id === id) || null; },
  url(id) { return SETTINGS.pages[id] || ''; },
  next(id) { const i = PATH.findIndex(x => x.id === id); return i >= 0 ? PATH[i + 1] || null : null; },

  /* Turn a button into a "Next stop" link.
     If the link is not set yet, the button tells the pupil to use the menu. */
  /* Open another page of the site. Inside a Google Sites embed we try to move
     the whole site (top window). If the embed box does not allow that,
     the page opens in a new tab instead, so a button never does nothing. */
  go(id) {
    const url = this.url(id); if (!url) return false;
    let left = false; const mark = () => { left = true; };
    addEventListener('pagehide', mark, { once: true }); addEventListener('beforeunload', mark, { once: true });
    try { (window.top || window).location.href = url; }
    catch (e) { if (window.top !== window) window.open(url, '_blank', 'noopener'); else location.href = url; return true; }
    if (window.top !== window) setTimeout(() => { if (!left && document.visibilityState === 'visible') window.open(url, '_blank', 'noopener'); }, 1600);
    return true;
  },

  /* Turn a button or link into a page link. */
  link(el, id, onMissing) {
    if (!el) return;
    const meta = this.info(id), url = this.url(id);
    if (url && el.tagName === 'A') { el.href = url; el.target = '_top'; }
    el.addEventListener('click', e => {
      e.preventDefault();
      if (this.go(id)) return;
      const msg = `“${meta ? meta.title : id}” is coming soon. 🔒`;
      if (onMissing) onMissing(msg); else alertSoft(el, msg);
    });
  },

  onChange(fn) { listeners.push(fn); },

  /* For testing: wipe this pupil's progress (keeps nothing) */
  resetAll() { Object.values(K).forEach(k => { try { localStorage.removeItem(k); } catch (e) {} }); },
  resetPage(id) { const p = progress(); delete p.pages[id]; write(K.progress, p); }
};

function alertSoft(el, msg) {                                // tiny note under a button
  let n = el.nextElementSibling;
  if (!n || !n.classList || !n.classList.contains('rasikh-note')) {
    n = document.createElement('p'); n.className = 'rasikh-note'; n.setAttribute('role', 'status');
    n.style.cssText = 'margin:.6em 0 0;font:500 14px/1.4 Inter,system-ui,sans-serif;color:inherit;opacity:.85';
    el.insertAdjacentElement('afterend', n);
  }
  n.textContent = msg;
}

/* One-time move of older saves into the shared file */
(function migrate() {
  const p = progress(); let changed = false;
  const t = read('kolejRasikh.town');
  if (t && !p.pages.town) {
    p.pages.town = { visits: 1, first: now(), last: now(), done: !!t.done };
    if (t.total) { p.pages.town.score = t.score; p.pages.town.total = t.total; p.pages.town.best = Math.round(t.score / t.total * 100); p.pages.town.attempts = 1; }
    p.pages.town.extra = { stamps: (t.stamps || []).length };
    if (t.name && !read(K.guest)) write(K.guest, t.name);
    changed = true;
  }
  const h = read('kolejRasikh.handbook');
  if (h && h.register && h.rules && h.letter && h.people && !(p.pages.admissions && p.pages.admissions.done)) {
    p.pages.admissions = Object.assign(p.pages.admissions || { visits: 1, first: now() }, { done: true, doneAt: now(), last: now() });
    changed = true;
  }
  if (changed) write(K.progress, p);
})();

/* ---------------------------------------------------------------------
   Fit to the visible part of a tall Google Sites embed box.
   If the embed box is taller than the screen, the bottom of the page is
   hidden. This measures how much is hidden and puts it in the CSS
   variable --rk-hb (px), so full-screen pages can lift their bottom edge.
   --------------------------------------------------------------------- */
(function fitVisible() {
  const root = document.documentElement;
  const set = px => { px = Math.max(0, Math.round(px)); if (root.style.getPropertyValue('--rk-hb') !== px + 'px') { root.style.setProperty('--rk-hb', px + 'px'); window.dispatchEvent(new Event('rasikh:fit')); } };
  set(0);
  if (window.top === window || !('IntersectionObserver' in window)) return;
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100%;pointer-events:none;visibility:hidden';
  const start = () => {
    document.body.appendChild(probe);
    const th = Array.from({ length: 101 }, (_, i) => i / 100);
    new IntersectionObserver(es => {
      const e = es[es.length - 1], r = e.boundingClientRect, ir = e.intersectionRect;
      if (!e.isIntersecting || !r.height) return set(0);
      const hiddenBelow = r.bottom - ir.bottom, visible = ir.height;
      set(visible < 380 ? Math.max(0, r.height - 380) : hiddenBelow);   // never squeeze below 380px
    }, { threshold: th }).observe(probe);
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();

flush();
window.Rasikh = Rasikh;
})();
