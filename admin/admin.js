/* Conlons Academy admin (single page).
 *  1. Sign-in gate: nothing but the sign-in form exists until Firebase confirms an authorised admin.
 *  2. Dashboard (built after sign-in): live inboxes for applications, enquiries, partnerships and fee requests.
 *  3. Curriculum manager: add, edit and remove the courses shown on the public website.
 * Real protection is enforced by Firebase Authentication + database.rules.json, not by this script. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CFG = window.CABS_CONFIG;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
if (!window.firebase) { $('#boot p').textContent = 'Could not load Firebase. Check your connection and reload.'; return; }
firebase.initializeApp(CFG.firebase);
const auth = firebase.auth(), db = firebase.database(), TS = firebase.database.ServerValue.TIMESTAMP;
const isAdmin = u => !!(u && u.email && CFG.adminEmails.some(e => e.toLowerCase() === u.email.toLowerCase()));

/* ===================================================================== sign-in */
const alertBox = (msg, ok) => { const a = $('#alert'); a.textContent = msg; a.className = 'alert' + (ok ? ' ok' : ''); a.hidden = false; };
const AUTH_MSG = {
  'auth/invalid-credential': 'Email or password is incorrect.', 'auth/wrong-password': 'Email or password is incorrect.', 'auth/user-not-found': 'Email or password is incorrect.',
  'auth/invalid-email': 'Enter a valid email address.', 'auth/user-disabled': 'This account has been disabled.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes or reset your password.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  'auth/operation-not-allowed': 'Email/password sign-in is not enabled in Firebase yet. See README.md.',
  'auth/configuration-not-found': 'Firebase Authentication is not set up yet. See README.md.'
};
const qs = new URLSearchParams(location.search);
let dashboardStarted = false;

function showLogin() {
  $('#boot').hidden = true; $('#login').hidden = false; document.body.className = 'login-body';
  if (qs.get('out')) alertBox('You have been signed out.', true);
  if (qs.get('denied')) alertBox('That account is not authorised to use the dashboard.');
}
$('#eye').addEventListener('click', () => { const p = $('#pass'), hide = p.type === 'password'; p.type = hide ? 'text' : 'password'; $('#eye').textContent = hide ? 'Hide' : 'Show'; });
$('#form').addEventListener('submit', async e => {
  e.preventDefault(); $('#alert').hidden = true;
  const email = $('#email').value.trim(), pass = $('#pass').value, btn = $('#go');
  if (!email || !pass) return alertBox('Enter your email and password.');
  btn.disabled = true; btn.textContent = 'Signing in…';
  try {
    await auth.setPersistence($('#keep').checked ? firebase.auth.Auth.Persistence.LOCAL : firebase.auth.Auth.Persistence.SESSION);
    const { user } = await auth.signInWithEmailAndPassword(email, pass);
    if (!isAdmin(user)) { await auth.signOut(); alertBox('That account is not authorised to use the dashboard.'); }
  } catch (err) { alertBox(AUTH_MSG[err.code] || 'Sign in failed (' + (err.code || err.message) + ').'); }
  btn.disabled = false; btn.textContent = 'Sign in'; $('#pass').value = '';
});
$('#forgot').addEventListener('click', async () => {
  const email = $('#email').value.trim();
  if (!email) { alertBox('Type your email above first, then choose "Forgot your password?".'); return $('#email').focus(); }
  try { await auth.sendPasswordResetEmail(email); alertBox('If that account exists, a password reset link has been emailed to ' + email + '.', true); }
  catch (err) { alertBox(AUTH_MSG[err.code] || 'Could not send the reset email.'); }
});

auth.onAuthStateChanged(u => {
  if (u && isAdmin(u)) { if (!dashboardStarted) { dashboardStarted = true; startDashboard(u); } return; }
  if (dashboardStarted) { location.replace('index.html?out=1'); return; }           // signed out while working: wipe the page
  if (u) { auth.signOut().then(() => location.replace('index.html?denied=1')); return; }
  showLogin();
});

/* ===================================================================== dashboard */
const SHELL = `
<div class="app">
  <div class="scrim" id="scrim"></div>
  <aside class="side" id="side">
    <div class="sb-brand"><img src="../assets/img/emblem.png" alt="" width="40" height="35"><div><b>Conlons Academy</b><small>Admissions</small></div></div>
    <nav id="nav" aria-label="Dashboard">
      <button data-view="overview"><svg viewBox="0 0 24 24"><path d="M3 12 12 3l9 9M5 10v10h5v-6h4v6h5V10"/></svg>Overview</button>
      <button data-view="applications"><svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5zM14 3v5h5M9 13h6M9 17h6"/></svg>Applications<em class="bd" data-b="applications"></em></button>
      <button data-view="enquiries"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>Enquiries<em class="bd" data-b="enquiries"></em></button>
      <button data-view="mou"><svg viewBox="0 0 24 24"><path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6"/></svg>Partnerships<em class="bd" data-b="mou"></em></button>
      <button data-view="prospectus"><svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/></svg>Fee requests<em class="bd" data-b="prospectus"></em></button>
      <button data-view="uploads"><svg viewBox="0 0 24 24"><path d="M12 16V4M7 8l5-5 5 5M4 20h16"/></svg>Documents<em class="bd" data-b="uploads"></em></button>
      <button data-view="messages"><svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>Messages<em class="bd" data-b="messages"></em></button>
      <button data-view="curriculum"><svg viewBox="0 0 24 24"><path d="M12 3 2 8l10 5 10-5-10-5zM6 10.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-5.5"/></svg>Curriculum</button>
      <button data-view="settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>Settings</button>
    </nav>
    <div class="sb-foot"><div class="who"><span id="who"></span></div><a href="../index.html" target="_blank" rel="noopener">View website</a><button id="out" type="button">Sign out</button></div>
  </aside>
  <div class="main">
    <header class="top"><button class="menu-b" id="menu" aria-label="Open menu"><i></i></button><h1 id="title">Overview</h1>
      <span class="live" id="live" title="Connection status"><i></i><span>Connecting</span></span>
      <div class="bellw"><button class="bell" id="bell" aria-label="Notifications" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg><em id="bellN" hidden>0</em></button>
        <div class="drop" id="drop" hidden><div class="drop-h"><b>New activity</b><button id="markAll" type="button">Mark all read</button></div><ul id="dropList"></ul></div></div>
    </header>
    <div id="banner" class="banner" hidden></div>
    <main id="view" tabindex="-1"></main>
  </div>
</div>`;

/* ---------- configuration ---------- */
const TYPES = {
  applications: { label: 'Applications', one: 'application', statuses: ['new', 'reviewing', 'accepted', 'waitlisted', 'rejected'],
    cols: [['fullName', 'Applicant'], ['diploma', 'Diploma', v => (v || '').split(' – ')[0]], ['category', 'Category'], ['createdAt', 'Received', 'time'], ['status', 'Status', 'status']],
    fields: [['fullName', 'Full name'], ['email', 'Email', 'mail'], ['phone', 'Phone / WhatsApp', 'tel'], ['institution', 'Current school / university / employer'], ['country', 'Country'], ['partner', 'Partner pathway'], ['diploma', 'Diploma'], ['credential', 'Credential'], ['category', 'Category'], ['sponsorship', 'Sponsorship'], ['attendance', 'Attendance'], ['goal', 'Career goal / enquiry'], ['documents', 'Documents', 'files'], ['declared', 'Handbook declaration', v => v ? 'Accepted' : ''], ['source', 'Submitted from', v => v === 'quick' ? 'Home page quick form' : 'Full application form']],
    title: r => r.fullName },
  enquiries: { label: 'Enquiries', one: 'enquiry', statuses: ['new', 'replied', 'archived'],
    cols: [['fullName', 'From'], ['email', 'Email'], ['message', 'Message', v => (v || '').slice(0, 70)], ['createdAt', 'Received', 'time'], ['status', 'Status', 'status']],
    fields: [['fullName', 'Name'], ['email', 'Email', 'mail'], ['phone', 'Phone', 'tel'], ['message', 'Message']], title: r => r.fullName },
  mou: { label: 'Partnership enquiries', one: 'partnership enquiry', statuses: ['new', 'replied', 'archived'],
    cols: [['fullName', 'Contact'], ['institution', 'Institution'], ['country', 'Country'], ['createdAt', 'Received', 'time'], ['status', 'Status', 'status']],
    fields: [['fullName', 'Name & title'], ['role', 'Official role'], ['institution', 'Institution'], ['country', 'Country'], ['email', 'Email', 'mail'], ['phone', 'Phone', 'tel'], ['message', 'Message / timeline']], title: r => r.institution || r.fullName },
  prospectus: { label: 'Fee requests', one: 'fee request', statuses: ['new', 'replied', 'archived'],
    cols: [['fullName', 'Name'], ['email', 'Email'], ['phone', 'Phone'], ['createdAt', 'Received', 'time'], ['status', 'Status', 'status']],
    fields: [['fullName', 'Name'], ['email', 'Email', 'mail'], ['phone', 'Phone', 'tel']], title: r => r.fullName },
  uploads: { label: 'Documents', one: 'document upload', statuses: ['new', 'reviewed', 'archived'],
    cols: [['fullName', 'From'], ['ref', 'Application ref'], ['files', 'Files', v => (v ? Object.keys(v).length : 0) + ' file(s)'], ['createdAt', 'Received', 'time'], ['status', 'Status', 'status']],
    fields: [['fullName', 'Name'], ['ref', 'Application reference'], ['email', 'Email', 'mail'], ['phone', 'Phone', 'tel'], ['note', 'Note'], ['files', 'Files', 'files']], title: r => r.fullName },
};
const KEYS = Object.keys(TYPES);
const VIEWS = { overview: 'Overview', applications: 'Applications', enquiries: 'Enquiries', mou: 'Partnership enquiries', prospectus: 'Fee requests', uploads: 'Documents', messages: 'Messages', curriculum: 'Curriculum', settings: 'Settings' };
const FACULTIES = { I: 'Faculty I: Corporate Integrity, Stewardship & Strategic Governance', II: 'Faculty II: Sustainability, Agribusiness & Enterprise Innovation', III: 'Faculty III: AI, Digital Resilience & Analytics', IV: 'Faculty IV: Project Execution, Logistics & Human Capital' };
const ASSESS = { CAPSTONE: 'Exam + Capstone & Oral Defence', COURSEWORK: 'Exam + Applied Coursework', EXAM: '100% Proctored Case Exam' };

/* ---------- state ---------- */
const S = { data: {}, known: {}, ready: {}, courses: [], coursesReady: false, view: 'overview', q: '', st: 'all', dip: 'all', open: null, edit: null, sound: localStorage.getItem('cabs_sound') !== '0' };
KEYS.forEach(k => { S.data[k] = []; S.known[k] = new Set(); S.ready[k] = false; });
const rows = k => S.data[k], unread = k => rows(k).filter(r => !r.seen);

/* ---------- helpers ---------- */
const tFmt = ts => ts ? new Date(ts).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
const ago = ts => { if (!ts) return ''; const s = Math.max(0, (Date.now() - ts) / 1000); if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; if (s < 604800) return Math.floor(s / 86400) + ' d ago'; return new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short' }); };
const pill = s => `<span class="pill s-${esc(s || 'new')}">${esc(s || 'new')}</span>`;
const waLink = p => 'https://wa.me/' + String(p || '').replace(/[^0-9]/g, '');
const banner = h => { const b = $('#banner'); b.hidden = !h; if (h) b.innerHTML = h; };
const fail = what => err => banner(`Could not ${what}: ${esc(err.message)}`);

/* ---------- notifications ---------- */
let actx = null;
const unlockAudio = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (_) {} };
addEventListener('click', unlockAudio, { once: true }); addEventListener('keydown', unlockAudio, { once: true });
function chime() {
  if (!S.sound) return; unlockAudio(); if (!actx) return;
  [[880, 0], [1175, .16], [1568, .32]].forEach(([f, t]) => {
    const o = actx.createOscillator(), g = actx.createGain(), n = actx.currentTime + t;
    o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.18, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + .5); o.start(n); o.stop(n + .55);
  });
}
function toast(title, body, onClick) {
  const t = document.createElement('button'); t.type = 'button'; t.className = 'toast';
  t.innerHTML = `<i></i><span><b>${esc(title)}</b><small>${esc(body)}</small></span>${onClick ? '<em aria-hidden="true">View</em>' : ''}`;
  t.onclick = () => { t.remove(); onClick && onClick(); };
  $('#toasts').appendChild(t); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 9000);
}
function announce(k, rec) {
  const T = TYPES[k], title = 'New ' + T.one + ': ' + (rec.fullName || 'Unknown');
  const body = k === 'applications' ? (rec.diploma || '').split(' – ')[0] + ' · ' + (rec.category || 'Quick form') : (rec.institution || rec.message || rec.email || '').slice(0, 80);
  const view = () => { setView(k); openRecord(k, rec.id); };
  toast(title, body + ' · reply drafted', view); chime();
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
    try { const n = new Notification(title, { body, icon: '../assets/img/apple-touch-icon.png', tag: rec.id }); n.onclick = () => { window.focus(); view(); n.close(); }; } catch (_) {}
  }
}
function updateBadges() {
  let total = 0;
  KEYS.forEach(k => { const n = unread(k).length; total += n; const b = $(`[data-b="${k}"]`); if (b) { b.textContent = n > 99 ? '99+' : n; b.hidden = !n; } });
  const mb = $('[data-b="messages"]'), pc = window.CABS_MESSAGES ? CABS_MESSAGES.pendingCount() : 0; if (mb) { mb.textContent = pc > 99 ? '99+' : pc; mb.hidden = !pc; }
  const bell = $('#bellN'); bell.textContent = total > 99 ? '99+' : total; bell.hidden = !total;
  document.title = (total ? '(' + total + ') ' : '') + 'Admissions dashboard | Conlons Academy';
  const items = KEYS.flatMap(k => unread(k).map(r => [k, r])).sort((a, b) => b[1].createdAt - a[1].createdAt);
  $('#dropList').innerHTML = items.length ? items.slice(0, 12).map(([k, r]) => `<li><button type="button" data-k="${k}" data-id="${esc(r.id)}"><b>${esc(TYPES[k].title(r))}</b><small>${esc(TYPES[k].label)} · ${ago(r.createdAt)}</small></button></li>`).join('') : '<li class="none">You are all caught up.</li>';
}

/* ---------- live data ---------- */
function listenInbox(k) {
  db.ref(k).orderByChild('createdAt').limitToLast(1000).on('value', snap => {
    const arr = []; snap.forEach(c => { const v = c.val(); if (v && typeof v === 'object') arr.push({ id: c.key, ...v }); });
    arr.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    if (S.ready[k]) arr.forEach(r => { if (!S.known[k].has(r.id)) announce(k, r); });
    S.known[k] = new Set(arr.map(r => r.id)); S.data[k] = arr; S.ready[k] = true;
    banner(null); updateBadges(); render(); refreshRecord();
  }, err => banner(/permission/i.test(err.message || '')
    ? 'Firebase is refusing access to the database. Publish the rules from <b>database.rules.json</b> (Firebase console → Realtime Database → Rules) and make sure you are signed in with an authorised admin email.'
    : 'Database error: ' + esc(err.message)));
}
function listenCourses() {
  db.ref('curriculum').on('value', snap => {
    const v = snap.val() || {};
    S.courses = Object.keys(v).map(code => {
      const r = v[code] || {}, mods = Array.isArray(r.modules) ? r.modules : Object.keys(r.modules || {}).sort((a, b) => a - b).map(i => r.modules[i]);
      return { code, ...r, modules: mods.filter(Boolean) };
    }).sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
    S.coursesReady = true; if (S.view === 'curriculum') render();
  }, fail('load the curriculum'));
}

/* ---------- views ---------- */
function setView(v) {
  S.view = v; S.q = ''; S.st = 'all'; S.dip = 'all';
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.view === v));
  $('#title').textContent = VIEWS[v]; closeMenu(); render(); scrollTo(0, 0); history.replaceState(null, '', '#' + v);
}
function render() {
  const el = $('#view'), v = S.view;
  if (v === 'overview') return renderOverview(el);
  if (v === 'settings') return renderSettings(el);
  if (v === 'curriculum') return renderCurriculum(el);
  if (v === 'messages') return CABS_MESSAGES.view(el);
  renderInbox(el, v);
}
const stat = (label, val, note, cls = '') => `<div class="stat ${cls}"><small>${label}</small><b>${val}</b><span>${note}</span></div>`;

function renderOverview(el) {
  const week = Date.now() - 7 * 864e5, all = KEYS.flatMap(k => rows(k).map(r => [k, r]));
  const apps = rows('applications'), by = {}, st = {};
  apps.forEach(a => { const c = (a.diploma || 'Other').split(' – ')[0]; by[c] = (by[c] || 0) + 1; st[a.status || 'new'] = (st[a.status || 'new'] || 0) + 1; });
  const top = Object.entries(by).sort((a, b) => b[1] - a[1]), max = top[0] ? top[0][1] : 1;
  const recent = all.sort((a, b) => b[1].createdAt - a[1].createdAt).slice(0, 8);
  const sum = r => r.diploma ? r.diploma.split(' – ')[0] : (r.institution || r.message || r.email || '');
  el.innerHTML = `<div class="stats">
    ${stat('Applications', apps.length, unread('applications').length + ' unread', 'a')}
    ${stat('New enquiries', unread('enquiries').length + unread('mou').length + unread('prospectus').length, 'enquiries, partnerships &amp; fee requests', 'b')}
    ${stat('Last 7 days', all.filter(([, r]) => r.createdAt > week).length, 'submissions of all kinds', 'c')}
    ${stat('Replies to send', window.CABS_MESSAGES ? CABS_MESSAGES.pendingCount() : 0, 'drafted and waiting in <b>Messages</b>', 'd')}</div>
  <div class="cols"><section class="card-a"><h2>Applications by diploma</h2>${top.length ? `<ul class="bars">${top.map(([c, n]) => `<li><span>${esc(c)}</span><div><i style="width:${Math.max(4, n / max * 100)}%"></i></div><b>${n}</b></li>`).join('')}</ul>` : '<p class="empty-s">No applications yet. They will appear here the moment someone applies.</p>'}</section>
  <section class="card-a"><h2>Latest activity</h2>${recent.length ? `<ul class="feed">${recent.map(([k, r]) => `<li><button type="button" data-k="${k}" data-id="${esc(r.id)}" class="${r.seen ? '' : 'un'}"><i></i><span><b>${esc(TYPES[k].title(r))}</b><small>${esc(TYPES[k].label)} · ${esc(sum(r))}</small></span><time>${ago(r.createdAt)}</time></button></li>`).join('')}</ul>` : '<p class="empty-s">Nothing yet.</p>'}</section></div>`;
}

function filteredInbox(k) {
  const q = S.q.toLowerCase().trim();
  return rows(k).filter(r => (S.st === 'all' || (r.status || 'new') === S.st) && (S.dip === 'all' || (r.diploma || '').startsWith(S.dip)) && (!q || Object.values(r).some(v => typeof v === 'string' && v.toLowerCase().includes(q))));
}
function renderInbox(el, k) {
  const T = TYPES[k], typing = document.activeElement && document.activeElement.id === 'q', caret = typing ? document.activeElement.selectionStart : 0;
  const list = filteredInbox(k), n = unread(k).length;
  const dips = k === 'applications' ? [...new Set(rows(k).map(r => (r.diploma || '').split(' – ')[0]).filter(Boolean))].sort() : [];
  el.innerHTML = `<div class="toolbar"><input id="q" type="search" placeholder="Search ${esc(T.label.toLowerCase())}…" value="${esc(S.q)}" aria-label="Search">
    <select id="fst" aria-label="Status"><option value="all">All statuses</option>${T.statuses.map(s => `<option ${S.st === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
    ${dips.length ? `<select id="fdip" aria-label="Diploma"><option value="all">All diplomas</option>${dips.map(d => `<option ${S.dip === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>` : ''}
    <button class="btn-s" id="csv" type="button">Export CSV</button></div>
  <p class="count">${list.length} of ${rows(k).length} ${esc(T.label.toLowerCase())}${n ? ` · <b>${n} unread</b> · <button class="lnk" id="readAll" type="button">mark all read</button>` : ''}</p>
  ${list.length ? `<div class="tw"><table class="tb"><thead><tr>${T.cols.map(c => `<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>${list.map(r => `<tr class="${r.seen ? '' : 'un'}" data-k="${k}" data-id="${esc(r.id)}" tabindex="0">${T.cols.map(([key, label, fmt]) => {
      const v = r[key]; let h = fmt === 'time' ? `<span title="${esc(tFmt(v))}">${ago(v)}</span>` : fmt === 'status' ? pill(v) : esc(typeof fmt === 'function' ? fmt(v) : v);
      if (key === 'fullName') h = (r.seen ? '' : '<i class="dot" title="Unread"></i>') + '<b>' + h + '</b>';
      return `<td data-l="${label}">${h || '–'}</td>`; }).join('')}<td class="go">›</td></tr>`).join('')}</tbody></table></div>`
    : `<div class="empty"><b>${rows(k).length ? 'No matches' : 'Nothing here yet'}</b><p>${rows(k).length ? 'Try clearing the search or filters.' : 'New ' + esc(T.label.toLowerCase()) + ' from the website will appear here instantly.'}</p></div>`}`;
  if (typing) { const q = $('#q'); q.focus(); q.setSelectionRange(caret, caret); }
}

function renderSettings(el) {
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  el.innerHTML = `<div class="cols one"><section class="card-a"><h2>Notifications</h2>
    <label class="sw"><input type="checkbox" id="snd" ${S.sound ? 'checked' : ''}><span>Play a chime when something new arrives</span></label>
    <p class="mut">Desktop alerts: <b>${perm === 'granted' ? 'enabled' : perm === 'denied' ? 'blocked in your browser' : perm === 'unsupported' ? 'not supported here' : 'not enabled'}</b>. They appear while this page is open in a background tab or window.</p>
    <div class="row"><button class="btn-s" id="enN" type="button" ${perm === 'granted' || perm === 'unsupported' ? 'disabled' : ''}>Enable desktop alerts</button><button class="btn-s" id="test" type="button">Send test notification</button></div></section>
  <section class="card-a"><h2>Account</h2><p class="mut">Signed in as <b>${esc(auth.currentUser.email)}</b>.</p><div class="row"><button class="btn-s" id="pw" type="button">Email me a password reset link</button><button class="btn-s dng" id="so" type="button">Sign out</button></div>
    <p class="mut" style="margin-top:1rem">Authorised admins: ${CFG.adminEmails.map(esc).join(', ')}. To add another admin, create the user in Firebase Authentication, then add the email to <code>js/firebase-config.js</code> and <code>database.rules.json</code>.</p></section></div>`;
}

/* ---------- curriculum list ---------- */
function renderCurriculum(el) {
  const q = S.q.toLowerCase().trim(), typing = document.activeElement && document.activeElement.id === 'q', caret = typing ? document.activeElement.selectionStart : 0;
  const list = S.courses.filter(c => (S.dip === 'all' || c.facultyCode === S.dip) && (!q || [c.code, c.title, c.expectation, ...(c.modules || [])].join(' ').toLowerCase().includes(q)));
  const empty = S.coursesReady && !S.courses.length;
  el.innerHTML = `${empty ? `<div class="note-a"><b>The website is showing its built-in list of 14 diplomas.</b><p>Import them once to start editing. After that, anything you add, change or delete here updates the public site (programmes page, home page and application forms) straight away.</p><button class="btn-s pri" id="seed" type="button">Import the 14 built-in diplomas</button></div>` : ''}
  <div class="toolbar"><input id="q" type="search" placeholder="Search courses or modules…" value="${esc(S.q)}" aria-label="Search courses">
    <select id="ffac" aria-label="Faculty"><option value="all">All faculties</option>${Object.keys(FACULTIES).map(f => `<option value="${f}" ${S.dip === f ? 'selected' : ''}>Faculty ${f}</option>`).join('')}</select>
    <button class="btn-s pri" id="addCourse" type="button">+ Add course</button></div>
  <p class="count">${list.length} of ${S.courses.length} courses</p>
  ${list.length ? `<div class="tw"><table class="tb"><thead><tr><th>Code</th><th>Course</th><th>Faculty</th><th>Assessment</th><th>Modules</th><th></th></tr></thead><tbody>${list.map(c => `<tr data-course="${esc(c.code)}" tabindex="0">
    <td data-l="Code"><b>${esc(c.code)}</b></td><td data-l="Course">${esc(c.title)}</td><td data-l="Faculty">${esc(c.facultyCode)}</td><td data-l="Assessment">${esc(ASSESS[c.assessmentType] || '')}</td><td data-l="Modules">${(c.modules || []).length}</td><td class="go">›</td></tr>`).join('')}</tbody></table></div>`
    : `<div class="empty"><b>${S.coursesReady ? (S.courses.length ? 'No matches' : 'No courses yet') : 'Loading…'}</b><p>${S.courses.length ? 'Try clearing the search or filter.' : 'Use "Add course" to create one.'}</p></div>`}`;
  if (typing) { const i = $('#q'); i.focus(); i.setSelectionRange(caret, caret); }
}

/* ---------- curriculum editor (drawer) ---------- */
const field = (label, name, val, o = {}) => `<label class="ff${o.w ? ' w' : ''}"><small>${label}${o.req ? ' *' : ''}</small>${o.area ? `<textarea name="${name}" rows="${o.rows || 3}" maxlength="${o.max || 1500}" ${o.req ? 'required' : ''}>${esc(val)}</textarea>` : `<input name="${name}" value="${esc(val)}" maxlength="${o.max || 200}" ${o.req ? 'required' : ''} ${o.attrs || ''}>`}${o.hint ? `<em>${o.hint}</em>` : ''}</label>`;
const modRow = (v = '') => `<li><span class="n"></span><input value="${esc(v)}" maxlength="300" aria-label="Module title" placeholder="Module title"><button type="button" data-mup aria-label="Move up">↑</button><button type="button" data-mdn aria-label="Move down">↓</button><button type="button" data-mrm aria-label="Remove module">✕</button></li>`;
const renumber = () => $$('#mods .n').forEach((n, i) => { n.textContent = i + 1; });
function nextCode() { const n = S.courses.reduce((m, c) => Math.max(m, parseInt(c.code.slice(4), 10) || 0), 0) + 1; return 'DIP-' + String(n).padStart(2, '0'); }

function openEditor(code) {
  const c = code ? S.courses.find(x => x.code === code) : null; if (code && !c) return;
  closeRecord(); S.edit = { code: code || null };
  const d = c || { code: nextCode(), facultyCode: 'I', assessmentType: 'COURSEWORK', title: '', expectation: '', target: '', outcomes: '', assessment: '', image: '', modules: ['', '', '', '', '', '', '', '', '', ''] };
  $('#dBody').innerHTML = `<div class="dh"><div><small>Curriculum</small><h2>${c ? 'Edit ' + esc(c.code) : 'Add a course'}</h2><span class="mut">Saved changes go live on the website immediately.</span></div><button class="x" data-x aria-label="Close">×</button></div>
  <form id="cform" class="dc" novalidate>
    <div class="fgrid2">
      ${field('Course code', 'code', d.code, { req: 1, attrs: (c ? 'readonly ' : '') + 'pattern="DIP-[0-9]{2,3}" inputmode="text"', hint: c ? 'The code cannot be changed. To rename, add a new course and delete this one.' : 'Format DIP-15' })}
      <label class="ff"><small>Faculty *</small><select name="facultyCode">${Object.entries(FACULTIES).map(([k, v]) => `<option value="${k}" ${d.facultyCode === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
    </div>
    ${field('Course title', 'title', d.title, { req: 1, w: 1, max: 200 })}
    <div class="fgrid2">
      ${field('Short tagline', 'expectation', d.expectation, { hint: 'Shown above the title on the course card', max: 200 })}
      <label class="ff"><small>Assessment type *</small><select name="assessmentType">${Object.entries(ASSESS).map(([k, v]) => `<option value="${k}" ${d.assessmentType === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
    </div>
    ${field('Market gap this diploma bridges', 'marketGap', d.marketGap || '', { area: 1, rows: 3, max: 800, w: 1, hint: 'Shown in the home page showcase and the course pop-up' })}
    ${field('How the diploma bridges it', 'bridgeSolution', d.bridgeSolution || '', { area: 1, rows: 3, max: 800, w: 1 })}
    ${field('Who it is for', 'target', d.target, { req: 1, area: 1, rows: 3, max: 1000, w: 1 })}
    ${field('Key learning outcomes', 'outcomes', d.outcomes, { req: 1, area: 1, rows: 3, max: 1500, w: 1, hint: 'Also shown on the course card' })}
    ${field('Summative assessment (Week 11)', 'assessment', d.assessment, { req: 1, area: 1, rows: 3, max: 1500, w: 1 })}
    <div class="ff w"><small>Course photo</small><input name="image" type="url" value="${esc(d.image)}" maxlength="600" placeholder="https://images.unsplash.com/…" inputmode="url"><em>Paste the address of any image (must start with https://). Leave blank to use the faculty cover art.</em>
      <div class="imgprev"><img id="imgPrev" alt="" ${d.image ? `src="${esc(d.image)}"` : 'hidden'}></div></div>
    <div class="ff w"><small>Weekly curriculum (one module per week)</small><ol id="mods" class="modsE">${d.modules.map(modRow).join('')}</ol><button class="btn-s" id="addMod" type="button">+ Add module</button></div>
    <p class="formerr" id="cerr" role="alert" hidden></p>
    <div class="row"><button class="btn-s pri" type="submit" id="saveC">${c ? 'Save changes' : 'Add course'}</button><button class="btn-s" type="button" data-x>Cancel</button>${c ? '<button class="btn-s dng" type="button" id="delC">Delete course</button>' : ''}</div>
  </form>`;
  renumber(); showDrawer();
}
function saveCourse(form) {
  const f = new FormData(form), get = n => String(f.get(n) || '').trim(), err = $('#cerr');
  const code = get('code').toUpperCase(), mods = $$('#mods input').map(i => i.value.trim()).filter(Boolean), image = get('image');
  const bad = !/^DIP-\d{2,3}$/.test(code) ? 'Course code must look like DIP-15.' : get('title').length < 3 ? 'Enter the course title.'
    : !get('target') || !get('outcomes') || !get('assessment') ? 'Complete “Who it is for”, “Key learning outcomes” and “Summative assessment”.'
    : !mods.length ? 'Add at least one module.' : image && !/^https:\/\//i.test(image) ? 'The photo address must start with https://' : !S.edit.code && S.courses.some(c => c.code === code) ? code + ' already exists.' : '';
  if (bad) { err.textContent = bad; err.hidden = false; return; }
  err.hidden = true;
  const rec = { title: get('title'), facultyCode: get('facultyCode'), assessmentType: get('assessmentType'), expectation: get('expectation'), target: get('target'), outcomes: get('outcomes'), assessment: get('assessment'), modules: mods, updatedAt: TS };
  if (get('marketGap')) rec.marketGap = get('marketGap');
  if (get('bridgeSolution')) rec.bridgeSolution = get('bridgeSolution');
  if (image) rec.image = image;
  const btn = $('#saveC'); btn.disabled = true;
  db.ref('curriculum/' + code).set(rec).then(() => { toast(code + ' saved', 'The website now shows this course.'); closeDrawer(); })
    .catch(e => { btn.disabled = false; err.textContent = 'Could not save: ' + e.message; err.hidden = false; });
}
function seedCourses() {
  const map = {}; (window.DIPLOMAS || []).forEach(({ code, ...rest }) => { map[code] = { ...rest, updatedAt: TS }; });
  db.ref('curriculum').update(map).then(() => toast('Imported', (window.DIPLOMAS || []).length + ' diplomas are now editable.')).catch(fail('import the diplomas'));
}

/* ---------- inbox record drawer ---------- */
function showDrawer() { $('#drawer').hidden = false; document.body.classList.add('lock'); }
function closeDrawer() { S.open = null; S.edit = null; $('#drawer').hidden = true; document.body.classList.remove('lock'); }
function closeRecord() { S.open = null; }
function openRecord(k, id) {
  const r = rows(k).find(x => x.id === id); if (!r) return;
  S.edit = null; S.open = { k, id }; showDrawer(); refreshRecord(true);
  if (!r.seen) db.ref(k + '/' + id).update({ seen: true }).catch(() => {});
}
function refreshRecord(force) {
  if (!S.open) return; const { k, id } = S.open, r = rows(k).find(x => x.id === id), T = TYPES[k], d = $('#dBody');
  if (!r) { d.innerHTML = '<div class="dh"><div><h2>Deleted</h2></div><button class="x" data-x aria-label="Close">×</button></div><p class="pad">This record was deleted.</p>'; return; }
  const note = $('#note'), keep = note && !force ? note.value : null, hadFocus = note && document.activeElement === note;
  const fields = T.fields.map(([key, label, fmt]) => {
    let v = r[key];
    if (fmt === 'files') { const fl = fileList(v); return fl.length ? `<div class="fv"><small>${label}</small><ul class="flist">${fl.map(f => `<li><span><b>${esc(f.name)}</b><small>${kbSize(f.size)}</small></span><button type="button" class="btn-s" data-file="${esc(f.path)}">Open</button></li>`).join('')}</ul></div>` : ''; }
    if (typeof fmt === 'function') v = fmt(v); if (!v) return '';
    let h = esc(v);
    if (fmt === 'mail') h = `<a href="mailto:${esc(v)}">${esc(v)}</a>`;
    if (fmt === 'tel') h = `<a href="tel:${esc(v)}">${esc(v)}</a> · <a href="${waLink(v)}" target="_blank" rel="noopener">WhatsApp</a>`;
    return `<div class="fv"><small>${label}</small><p>${h}</p></div>`;
  }).join('');
  d.innerHTML = `<div class="dh"><div><small>${esc(T.label)} · ${esc(r.ref || '')}</small><h2>${esc(T.title(r))}</h2><span class="mut">Received ${esc(tFmt(r.createdAt))}</span></div><button class="x" data-x aria-label="Close">×</button></div>
  <div class="dc"><div class="sts" role="group" aria-label="Status">${T.statuses.map(s => `<button type="button" class="${(r.status || 'new') === s ? 'on' : ''} s-${s}" data-st="${s}">${s}</button>`).join('')}</div>
  ${r.email || r.phone ? '<button type="button" class="btn-s jump" data-jump="mcHost">✉ Reply (draft ready)</button>' : ''}
  <div class="fvs">${fields}</div>
  ${CABS_MESSAGES.panelHTML()}
  <label class="nl"><small>Internal notes</small><textarea id="note" rows="4" maxlength="2000" placeholder="Visible to admins only">${esc(r.notes || '')}</textarea></label>
  <div class="row"><button class="btn-s pri" id="saveN" type="button">Save note</button>${r.email ? `<a class="btn-s" href="mailto:${esc(r.email)}?subject=${encodeURIComponent('Conlons Academy ' + (k === 'applications' ? 'application ' : 'enquiry ') + (r.ref || ''))}">Reply by email</a>` : ''}${k === 'applications' ? '<button class="btn-s" id="pdf" type="button">Download PDF</button>' : ''}<button class="btn-s dng" id="del" type="button">Delete</button></div></div>`;
  if (keep !== null) { $('#note').value = keep; if (hadFocus) $('#note').focus(); }
  if (r.email || r.phone) CABS_MESSAGES.mount($('#mcHost'), k, r); else $('#mcHost').innerHTML = '<p class="mut">No email or phone number on this record, so there is nobody to message.</p>';
}
const fileList = v => (v ? (Array.isArray(v) ? v : Object.keys(v).sort((a, b) => a - b).map(i => v[i])) : []).filter(f => f && f.path);
const kbSize = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
function openFile(path) {
  if (!firebase.storage) return toast('Storage unavailable', 'Firebase Storage could not be loaded.');
  firebase.storage().ref(path).getDownloadURL().then(u => window.open(u, '_blank', 'noopener'), err => toast('Could not open the file', /object-not-found/.test(err.code) ? 'The file no longer exists.' : 'Check that Firebase Storage is enabled and its rules are published.'));
}

/* ---------- csv ---------- */
function exportCsv(k) {
  const T = TYPES[k], cols = [['ref', 'Reference'], ...T.fields.filter(f => typeof f[2] !== 'function' && f[2] !== 'files').map(f => [f[0], f[1]]), ['status', 'Status'], ['notes', 'Notes'], ['createdAt', 'Received']];
  const cell = v => { v = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const lines = filteredInbox(k).map(r => cols.map(([key]) => cell(key === 'createdAt' ? (r.createdAt ? new Date(r.createdAt).toISOString() : '') : r[key])).join(','));
  const blob = new Blob(['\ufeff' + [cols.map(c => cell(c[1])).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cabs-' + k + '-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
const markAll = ks => {
  const up = {}; ks.forEach(k => unread(k).forEach(r => { up[k + '/' + r.id + '/seen'] = true; }));
  if (Object.keys(up).length) db.ref().update(up).catch(fail('update'));
};

/* ---------- shell + events ---------- */
let closeMenu = () => {};
function startDashboard(user) {
  const app = $('#app'); app.innerHTML = SHELL; app.hidden = false; $('#boot').hidden = true; $('#login').hidden = true; document.body.className = 'dash';
  $('#who').textContent = user.email;
  const side = $('#side'), scrim = $('#scrim');
  closeMenu = () => { side.classList.remove('open'); scrim.classList.remove('on'); };
  $('#menu').onclick = () => { side.classList.add('open'); scrim.classList.add('on'); };
  scrim.onclick = closeMenu;
  $('#nav').addEventListener('click', e => { const b = e.target.closest('button[data-view]'); if (b) setView(b.dataset.view); });
  $('#out').onclick = () => auth.signOut();
  $('#bell').onclick = e => { e.stopPropagation(); const d = $('#drop'); d.hidden = !d.hidden; $('#bell').setAttribute('aria-expanded', !d.hidden); };
  $('#markAll').onclick = () => markAll(KEYS);
  document.addEventListener('click', e => { if (!e.target.closest('.bellw')) $('#drop').hidden = true; });

  const view = $('#view');
  view.addEventListener('click', e => {
    const id = e.target.id, tr = e.target.closest('tr[data-id]'), course = e.target.closest('tr[data-course]');
    if (tr) return openRecord(tr.dataset.k, tr.dataset.id);
    if (course) return openEditor(course.dataset.course);
    if (id === 'csv') exportCsv(S.view); if (id === 'readAll') markAll([S.view]);
    if (id === 'addCourse') openEditor(null); if (id === 'seed') seedCourses();
    if (id === 'enN') Notification.requestPermission().then(render);
    if (id === 'test') { toast('Test notification', 'Notifications are working.'); chime(); if ('Notification' in window && Notification.permission === 'granted') new Notification('Conlons Academy', { body: 'Test notification', icon: '../assets/img/apple-touch-icon.png' }); }
    if (id === 'pw') auth.sendPasswordResetEmail(auth.currentUser.email).then(() => toast('Email sent', 'Check ' + auth.currentUser.email));
    if (id === 'so') auth.signOut();
  });
  view.addEventListener('keydown', e => { if (e.key !== 'Enter') return; const tr = e.target.closest('tr[data-id]'), c = e.target.closest('tr[data-course]'); if (tr) openRecord(tr.dataset.k, tr.dataset.id); else if (c) openEditor(c.dataset.course); });
  view.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value; render(); } if (e.target.id === 'snd') { S.sound = e.target.checked; localStorage.setItem('cabs_sound', S.sound ? '1' : '0'); } });
  view.addEventListener('change', e => { if (e.target.id === 'fst') S.st = e.target.value; else if (e.target.id === 'fdip') S.dip = e.target.value; else if (e.target.id === 'ffac') S.dip = e.target.value; else return; render(); });
  document.addEventListener('click', e => {                                                   // bell list + overview feed
    const t = e.target.closest('button[data-k][data-id]:not([data-m])'); if (!t) return;
    $('#drop').hidden = true; if (t.closest('.drop') && S.view !== t.dataset.k) setView(t.dataset.k); openRecord(t.dataset.k, t.dataset.id);
  });

  $('#drawer').addEventListener('click', async e => {
    if (e.target.closest('[data-x]')) return closeDrawer();
    const fb = e.target.closest('[data-file]'); if (fb) return openFile(fb.dataset.file);
    const jp = e.target.closest('[data-jump]'); if (jp) { const t = $('#' + jp.dataset.jump); return t && t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    if (S.edit) return editorClick(e);
    if (!S.open) return;
    const { k, id } = S.open, ref = db.ref(k + '/' + id), r = rows(k).find(x => x.id === id), st = e.target.closest('[data-st]');
    if (st) ref.update({ status: st.dataset.st, updatedAt: TS }).catch(fail('update'));
    if (e.target.id === 'saveN') { e.target.disabled = true; try { await ref.update({ notes: $('#note').value.slice(0, 2000) }); toast('Saved', 'Note saved'); } catch (err) { fail('save')(err); } e.target.disabled = false; }
    if (e.target.id === 'del' && confirm('Delete this ' + TYPES[k].one + ' permanently? This cannot be undone.')) { closeDrawer(); ref.remove().catch(fail('delete')); }
    if (e.target.id === 'pdf' && r) window.CABS_PDF(TYPES[k].fields.filter(f => r[f[0]] && typeof f[2] !== 'function' && f[2] !== 'files').map(f => [f[1], r[f[0]]]), r.ref || id, 'Application Form · March 2027 Intake', tFmt(r.createdAt));
  });
  $('#drawer').addEventListener('submit', e => { if (e.target.id === 'cform') { e.preventDefault(); saveCourse(e.target); } });
  $('#drawer').addEventListener('input', e => {
    if (e.target.name === 'image') { const p = $('#imgPrev'), v = e.target.value.trim(); p.hidden = !/^https:\/\//i.test(v); if (!p.hidden) p.src = v; }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeDrawer(); closeMenu(); const d = $('#drop'); if (d) d.hidden = true; } });
  setInterval(() => { updateBadges(); const a = document.activeElement; if (!S.open && !S.edit && !(a && (['q', 'note'].includes(a.id) || (a.closest && a.closest('.mc'))))) render(); }, 60000);

  db.ref('.info/connected').on('value', s => { const l = $('#live'); l.className = 'live ' + (s.val() ? 'on' : 'off'); $('span', l).textContent = s.val() ? 'Live' : 'Offline'; });
  CABS_MESSAGES.init({ db, TS, KEYS, TYPES, user, rows, toast: (t, b) => toast(t, b), fail, openRecord, setView,
    refresh: logOnly => { updateBadges(); if (S.view === 'messages' || S.view === 'overview') render(); if (logOnly) refreshRecord(); } });
  KEYS.forEach(listenInbox); listenCourses();
  const h = location.hash.slice(1); setView(VIEWS[h] ? h : 'overview');
}
function editorClick(e) {
  const li = e.target.closest('#mods li'), t = e.target;
  if (t.id === 'addMod') { $('#mods').insertAdjacentHTML('beforeend', modRow()); renumber(); $$('#mods input').pop().focus(); }
  else if (li && t.closest('[data-mrm]')) { li.remove(); renumber(); }
  else if (li && t.closest('[data-mup]') && li.previousElementSibling) { li.parentNode.insertBefore(li, li.previousElementSibling); renumber(); }
  else if (li && t.closest('[data-mdn]') && li.nextElementSibling) { li.parentNode.insertBefore(li.nextElementSibling, li); renumber(); }
  else if (t.id === 'delC' && confirm('Delete ' + S.edit.code + ' from the website? This cannot be undone.')) { const code = S.edit.code; closeDrawer(); db.ref('curriculum/' + code).remove().then(() => toast(code + ' deleted', 'It no longer appears on the website.')).catch(fail('delete')); }
}
})();
