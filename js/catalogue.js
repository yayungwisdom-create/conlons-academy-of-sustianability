/* Programme catalogue: filters, detail dialog and live updates.
   The page ships with the built-in catalogue (js/programmes-data.js). When the Firebase "curriculum"
   node contains courses (managed from the admin dashboard), those replace the built-in list. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FAC = { I: ['Faculty I', 'Corporate Integrity, Stewardship & Strategic Governance'], II: ['Faculty II', 'Sustainability, Agribusiness & Enterprise Innovation'], III: ['Faculty III', 'Artificial Intelligence, Digital Resilience & Analytics'], IV: ['Faculty IV', 'Project Execution, Logistics & Human Capital'] };
const AT = { CAPSTONE: 'Exam + Capstone Defence', COURSEWORK: 'Exam + Portfolio/Charter', EXAM: '100% Proctored Exam' };
const ALT = ['photo-1523240795612-9a054b0db644', 'photo-1522202176988-66273c2fd55f', 'photo-1524178232363-1fb2b075b655', 'photo-1562774053-701939374585', 'photo-1481627834876-b7833e8f5570', 'photo-1523050854058-8df90110c9f1', 'photo-1541339907198-e08756dedf3f', 'photo-1580582932707-520aed937b7b']
  .map(id => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=72`);
const FEATURED = ['DIP-01', 'DIP-05', 'DIP-09'];
let list = (window.DIPLOMAS || []).slice();
let state = { level: 'all', fac: 'all', q: '' };

/* ---------- rendering ---------- */
const altFor = i => ALT[i % ALT.length];
const facOf = d => FAC[d.facultyCode] ? d.facultyCode : 'I';

function cardHTML(d, i) {
  const f = facOf(d);
  return `<article class="card rv in" data-code="${esc(d.code)}" data-level="${esc(d.assessmentType.toLowerCase())}" data-fac="${f}">
  <div class="im f-${f}"><span class="code">${esc(d.code)}</span>${d.image ? `<img src="${esc(d.image)}" data-alt="${esc(altFor(i))}" alt="${esc(d.expectation || d.title)}" loading="lazy" width="700" height="437" data-photo>` : ''}</div>
  <div class="bd"><span class="kick">${FAC[f][0]}${d.expectation ? ' · ' + esc(d.expectation) : ''}</span><h3>${esc(d.title)}</h3><p>${esc(d.outcomes)}</p>
  <div class="meta"><span class="chip">12 weeks</span><span class="chip">${AT[d.assessmentType] || ''}</span><span class="chip chip-award" data-award></span></div>
  <div class="acts"><button class="btn btn-out btn-sm" type="button" data-open="${esc(d.code)}">View modules</button><a class="btn btn-navy btn-sm" href="apply.html?p=${encodeURIComponent(d.code)}">Apply</a></div></div></article>`;
}
function renderGrid() {
  const grid = $('#grid'); if (!grid) return;
  grid.innerHTML = list.map(cardHTML).join('');
  filter(); syncPartner();
}
function renderFeatured() {
  const box = $('#featured'); if (!box) return;
  const pick = FEATURED.map(c => list.find(d => d.code === c)).filter(Boolean);
  const chosen = pick.length === 3 ? pick : list.slice(0, 3);
  box.innerHTML = chosen.map((d, i) => cardHTML(d, i)).join('');
  syncPartner();
}
const syncPartner = () => window.CABS_PARTNER && window.CABS_PARTNER.apply();
function fillSelects() {
  $$('select[name=diploma]').forEach(sel => {
    const keep = sel.value, first = sel.options[0] ? sel.options[0].outerHTML : '<option value="">Select…</option>';
    sel.innerHTML = first + list.map(d => `<option value="${esc(d.code + ' – ' + d.title)}">${esc(d.code + ' – ' + d.title)}</option>`).join('');
    sel.value = keep;
  });
  const p = new URLSearchParams(location.search).get('p');
  if (p) $$('select[name=diploma]').forEach(sel => [...sel.options].forEach(o => { if (o.value.startsWith(p + ' ')) sel.value = o.value; }));
}

/* ---------- filters (programmes page) ---------- */
function filter() {
  const cards = $$('#grid .card[data-code]'); if (!cards.length && !$('#grid')) return;
  const t = state.q.trim().toLowerCase(); let n = 0;
  cards.forEach(c => {
    const d = list.find(x => x.code === c.dataset.code) || {};
    const hay = (c.textContent + ' ' + (d.modules || []).join(' ') + ' ' + (d.target || '')).toLowerCase();
    const ok = (state.level === 'all' || c.dataset.level === state.level) && (state.fac === 'all' || c.dataset.fac === state.fac) && (!t || hay.includes(t));
    c.hidden = !ok; n += ok;
  });
  $('#cnt') && ($('#cnt').textContent = n); $('#tot') && ($('#tot').textContent = list.length); $('#none') && ($('#none').hidden = n > 0);
}
function bindFilters() {
  if (!$('#grid')) return;
  const q = $('#q'), fac = $('#fac'), seg = $$('[data-lv]');
  q && q.addEventListener('input', () => { state.q = q.value; filter(); });
  fac && fac.addEventListener('change', () => { state.fac = fac.value; filter(); });
  seg.forEach(b => b.addEventListener('click', () => { state.level = b.dataset.lv; seg.forEach(x => x.setAttribute('aria-pressed', x === b)); filter(); }));
  $('#reset')?.addEventListener('click', () => { state = { level: 'all', fac: 'all', q: '' }; q.value = ''; fac.value = 'all'; seg.forEach((x, i) => x.setAttribute('aria-pressed', i === 0)); filter(); });
  const pf = new URLSearchParams(location.search).get('fac');
  if (pf && FAC[pf] && fac) { fac.value = pf; state.fac = pf; }
  filter();
}

/* ---------- detail dialog ---------- */
const dm = $('#dm'), body = $('#dm-body');
let lastFocus = null;
function openDialog(code) {
  const i = list.findIndex(x => x.code === code); if (i < 0 || !dm) return;
  const d = list[i], f = facOf(d), partner = (window.CABS_PARTNER && window.CABS_PARTNER.get()) || { certificateTitle: 'Official Academic Diploma Certificate', certificateIssuer: 'Awarded solely by Federal College of Education (Technical), Akoka.' };
  lastFocus = document.activeElement;
  body.innerHTML = `<div class="dm-h f-${f}">${d.image ? `<img src="${esc(d.image)}" data-alt="${esc(altFor(i))}" alt="" data-photo>` : ''}<div class="dm-ht"><small>${esc(d.code)} · ${FAC[f][0]}</small><h2 id="dm-t">${esc(d.title)}</h2><small>${esc(FAC[f][1])}</small></div></div>
  <div class="dm-b"><div class="dm-facts"><div><b>Awarding body</b>FCE (Technical), Akoka</div><div><b>Duration &amp; load</b>12 weeks · 120–200 hours</div><div><b>Delivery</b>10 weeks online + 2 campus visits</div><div><b>Assessment</b>${AT[d.assessmentType] || ''}</div></div>
  <div class="cert"><b>Certificate you will receive</b><span>${esc(partner.certificateTitle)}</span><small>${esc(partner.certificateIssuer)}</small></div>
  ${d.marketGap ? `<div class="gapbox"><div><b>Market gap this diploma bridges</b><p>${esc(d.marketGap)}</p></div><div><b>How it bridges it</b><p>${esc(d.bridgeSolution || '')}</p></div></div>` : ''}
  <div><h3>Who it is for</h3><p>${esc(d.target)}</p></div><div><h3>Key learning outcomes</h3><p>${esc(d.outcomes)}</p></div>
  <div><h3>10-week core curriculum</h3><ol class="mods">${(d.modules || []).map(m => `<li>${esc(m)}</li>`).join('')}</ol></div>
  <div><h3>Summative assessment (Week 11, on campus)</h3><p>${esc(d.assessment)}</p></div>
  <p class="upg"><b>Optional upgrade (additional cost).</b> ${esc(partner.upgradeNote || 'You may add a Conlons Executive or Advanced Certificate when you register.')}</p>
  <div class="dm-f"><a class="btn btn-gold" href="apply.html?p=${encodeURIComponent(d.code)}">Apply for ${esc(d.code)}</a><button class="btn btn-out" type="button" data-close>Close</button></div></div>`;
  dm.showModal(); $('.dm-in', dm).scrollTop = 0; document.body.style.overflow = 'hidden';
  history.replaceState(null, '', '#' + code);
}
function bindDialog() {
  if (!dm) return;
  dm.addEventListener('close', () => { document.body.style.overflow = ''; history.replaceState(null, '', location.pathname + location.search); lastFocus?.focus?.(); });
  dm.addEventListener('click', e => { if (e.target === dm || e.target.closest('[data-close]')) dm.close(); });
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (/^DIP-\d+$/.test(h) && !dm.open) openDialog(h); });
  const h = location.hash.slice(1); if (/^DIP-\d+$/.test(h)) openDialog(h);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openDialog(b.dataset.open); });

/* ---------- live catalogue from Firebase ---------- */
function fromDb(v) {
  return Object.keys(v || {}).map(code => {
    const r = v[code]; if (!r || typeof r !== 'object' || !/^DIP-\d+$/.test(code)) return null;
    const mods = Array.isArray(r.modules) ? r.modules : Object.keys(r.modules || {}).sort((a, b) => a - b).map(k => r.modules[k]);
    return { code, title: r.title || '', facultyCode: r.facultyCode || 'I', assessmentType: r.assessmentType || 'EXAM', expectation: r.expectation || '', target: r.target || '', outcomes: r.outcomes || '', assessment: r.assessment || '', marketGap: r.marketGap || '', bridgeSolution: r.bridgeSolution || '', image: r.image || '', modules: mods.filter(Boolean) };
  }).filter(d => d && d.title).sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
}
function loadLive() {
  const db = window.CABS_DB && window.CABS_DB(); if (!db) return;
  Promise.race([db.ref('curriculum').once('value'), new Promise((_, no) => setTimeout(no, 8000))]).then(snap => {
    const live = fromDb(snap.val()); if (!live.length) return;
    list = live; window.DIPLOMAS = live;
    renderGrid(); renderFeatured(); fillSelects(); syncPartner(); dispatchEvent(new Event('cabs:catalogue'));
  }).catch(() => { /* keep the built-in catalogue */ });
}

bindFilters(); bindDialog(); fillSelects(); loadLive();
})();
