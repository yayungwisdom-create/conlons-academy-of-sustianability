/* Partner pathways: remembers the visitor's chosen partner institution and keeps every
   partner-dependent element on the page (certificate details, award chips, form selects) in sync. */
(() => {
'use strict';
const LIST = window.CABS_PARTNERS || [];
if (!LIST.length) return;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = 'cabs_partner';
const read = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } };
const get = () => LIST.find(p => p.id === read()) || LIST[0];

function apply() {
  const p = get();
  $$('[data-partner]').forEach(b => b.setAttribute('aria-pressed', b.dataset.partner === p.id));
  $$('[data-p]').forEach(e => { e.textContent = p[e.dataset.p] || ''; });
  $$('[data-award]').forEach(e => { e.textContent = p.cardAwardLabel; });
  $$('[data-p-href]').forEach(a => { a.href = a.dataset.pHref + '?partner=' + encodeURIComponent(p.id); });
  $$('select[name=partner]').forEach(s => { if (!s.dataset.touched) s.value = p.selectValue; });
  const sw = document.getElementById('pSwitch'); if (sw) sw.value = p.id;
}
function set(id) {
  if (!LIST.some(p => p.id === id)) return;
  try { localStorage.setItem(KEY, id); } catch (_) {}
  apply(); dispatchEvent(new CustomEvent('cabs:partner', { detail: get() }));
}

document.addEventListener('click', e => { const b = e.target.closest('[data-partner]'); if (b) set(b.dataset.partner); });
document.addEventListener('change', e => {
  if (e.target.id === 'pSwitch') set(e.target.value);
  if (e.target.matches('select[name=partner]')) { e.target.dataset.touched = '1'; const p = LIST.find(x => x.selectValue === e.target.value); if (p) set(p.id); }
});

const fromUrl = new URLSearchParams(location.search).get('partner');
if (fromUrl) try { localStorage.setItem(KEY, fromUrl); } catch (_) {}
window.CABS_PARTNER = { list: LIST, get, set, apply };
apply();
})();
