/* Admin "Messages" centre.
 *  - Every submission that reaches the dashboard gets an automatic reply DRAFT (acknowledgement) ready to send.
 *  - The composer lets staff pick a template, edit and format the text, preview it, and send it by e-mail (Gmail / mail app) or WhatsApp.
 *  - Every message that is opened for sending is logged to Firebase (messages/…) so the team can see who has been contacted.
 * Browsers cannot send e-mail or WhatsApp silently, so sending is one click: the message opens, fully written, in Gmail / the mail app / WhatsApp. */
window.CABS_MESSAGES = (() => {
'use strict';
const M = window.CABS_MSG;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
let A = null;                                   // API handed over by admin.js
let overrides = {}, settings = Object.assign({}, M.DEFAULT_SETTINGS), log = [];
let C = null;                                   // the composer that is currently on screen
let tab = 'outbox', editing = null, histQ = '';

const esc = s => M.escHtml(s == null ? '' : s);
const SCOPES = { applications: 'Applications', enquiries: 'Enquiries', mou: 'Partnerships', prospectus: 'Fee requests', uploads: 'Documents', general: 'Anyone (general)' };

/* ===================================================================== data */
function init(api) {
  A = api;
  A.db.ref('templates').on('value', s => { overrides = s.val() || {}; A.refresh(); }, () => {});
  A.db.ref('settings/messaging').on('value', s => { settings = Object.assign({}, M.DEFAULT_SETTINGS, s.val() || {}); A.refresh(); }, () => {});
  A.db.ref('messages').orderByChild('createdAt').limitToLast(1500).on('value', s => {
    log = []; s.forEach(c => { const v = c.val(); if (v) log.push(Object.assign({ id: c.key }, v)); });
    log.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); A.refresh(true);
  }, () => {});
}
function templates() {
  const map = {}; M.DEFAULTS.forEach(d => { map[d.id] = Object.assign({}, d, { custom: false, overridden: false }); });
  Object.keys(overrides).forEach(id => {
    const o = overrides[id]; if (!o || typeof o !== 'object') return;
    const isDefault = M.DEFAULTS.some(d => d.id === id);
    map[id] = { id, scope: o.scope || (map[id] && map[id].scope) || 'general', name: o.name || id, subject: o.subject || '', body: o.body || '', custom: !isDefault, overridden: true };
  });
  return Object.values(map);
}
const tpl = id => templates().find(t => t.id === id);
const keyOf = (k, id) => k + '/' + id;
const sentSet = () => new Set(log.map(l => l.key));
function pending() {
  const sent = sentSet();
  return A.KEYS.flatMap(k => A.rows(k).filter(r => !sent.has(keyOf(k, r.id)) && (r.email || r.phone) && r.status !== 'archived').map(r => [k, r]))
    .sort((a, b) => b[1].createdAt - a[1].createdAt);
}
const pendingCount = () => (A ? pending().length : 0);
const when = ts => ts ? new Date(ts).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

/* ===================================================================== composer */
function preferredChannel(rec) { return rec && rec.phone ? 'whatsapp' : 'email'; }
function newComposer(type, rec, templateId, channel) {
  const ch = channel || (type === 'general' ? 'email' : preferredChannel(rec));
  C = { type, rec: rec || null, key: rec ? keyOf(type, rec.id) : 'adhoc', status: rec ? rec.status || 'new' : '', templateId: templateId || M.suggestFor(type, rec && rec.status), channel: ch, dirty: false, ad: { name: '', to: '' }, to: '', subject: '', body: '', host: null, focus: null };
  redraft(); return C;
}
function recipient() { return C.rec ? (C.channel === 'email' ? C.rec.email : C.rec.phone) || '' : C.ad.to; }
function ctx() { return M.context(C.type === 'general' ? 'general' : C.type, C.rec, settings, C.rec ? null : { name: C.ad.name }); }
function redraft() {
  const t = tpl(C.templateId) || M.DEFAULTS[0], c = ctx();
  C.subject = M.fill(t.subject, c); C.body = M.fill(t.body, c); C.to = recipient(); C.dirty = false;
}
function options() {
  const all = templates(), sug = M.suggestFor(C.type, C.rec && C.rec.status);
  const mine = all.filter(t => t.scope === C.type), gen = all.filter(t => t.scope === 'general'), rest = all.filter(t => t.scope !== C.type && t.scope !== 'general');
  const opt = t => `<option value="${esc(t.id)}" ${t.id === C.templateId ? 'selected' : ''}>${esc(t.name)}${t.id === sug && C.rec ? ' (suggested)' : ''}</option>`;
  const grp = (label, arr) => arr.length ? `<optgroup label="${label}">${arr.map(opt).join('')}</optgroup>` : '';
  return grp(C.rec ? SCOPES[C.type] : 'Applicants', C.rec ? mine : all.filter(t => t.scope === 'applications')) + grp('General', gen) + (C.rec ? grp('Other', rest) : grp('Other', all.filter(t => t.scope !== 'applications' && t.scope !== 'general')));
}
function previewHTML() {
  const body = M.toHtml(C.body);
  return C.channel === 'whatsapp'
    ? `<div class="wab"><div class="wab-b">${body}<span class="wab-t">now ✓✓</span></div></div>`
    : `<div class="emp"><div class="emp-h"><span><b>From:</b> ${esc(settings.senderName)}</span><span><b>To:</b> ${esc(C.to) || '<i>no address</i>'}</span><span><b>Subject:</b> ${esc(C.subject)}</span></div><div class="emp-b">${body}</div></div>`;
}
function historyFor(key) {
  const rows = log.filter(l => l.key === key).slice(0, 6);
  return rows.length ? `<ul class="mc-hist">${rows.map(l => `<li><b>${l.channel === 'whatsapp' ? 'WhatsApp' : l.channel === 'email' ? 'Email' : 'Handled'}</b> · ${esc((tpl(l.template) || { name: l.template }).name)} · ${when(l.createdAt)}</li>`).join('')}</ul>` : '';
}
function composerHTML() {
  const wa = C.channel === 'whatsapp', phs = M.PLACEHOLDERS.map(([k, d]) => `<option value="${k}">${d}</option>`).join('');
  const blank = M.hasBlanks(C.body);
  return `<div class="mc-top"><h3>${C.rec ? 'Reply to ' + esc(C.rec.fullName || 'sender') : 'New message'}</h3>${C.rec && !sentSet().has(C.key) ? '<span class="mc-draft">Draft ready</span>' : ''}</div>
  <div class="mc-grid">
    <label class="ff"><small>Template</small><select data-mc="tpl">${options()}</select></label>
    <div class="ff"><small>Send by</small><div class="seg-s" role="group" aria-label="Channel"><button type="button" data-mc="ch" data-ch="email" aria-pressed="${!wa}">Email</button><button type="button" data-mc="ch" data-ch="whatsapp" aria-pressed="${wa}">WhatsApp</button></div></div>
  </div>
  ${C.rec ? '' : `<label class="ff"><small>Recipient name (used in the greeting)</small><input data-mc="adName" value="${esc(C.ad.name)}" maxlength="120" placeholder="e.g. Ada Okafor"></label>`}
  <label class="ff"><small>${wa ? 'WhatsApp number (with country code, or local number)' : 'To (email address)'}</small><input data-mc="to" value="${esc(C.to)}" maxlength="200" inputmode="${wa ? 'tel' : 'email'}" placeholder="${wa ? '+233 200 000 000' : 'name@example.com'}"></label>
  ${wa ? '' : `<label class="ff"><small>Subject</small><input data-mc="subject" value="${esc(C.subject)}" maxlength="300"></label>`}
  <div class="ff"><small>Message</small>
    <div class="fmt"><button type="button" data-mc="b" title="Bold"><b>B</b></button><button type="button" data-mc="i" title="Italic"><i>I</i></button><button type="button" data-mc="bul" title="Bullet list">• List</button>
      <select data-mc="ph" aria-label="Insert details"><option value="">Insert detail…</option>${phs}</select></div>
    <textarea data-mc="body" rows="13" maxlength="4000">${esc(C.body)}</textarea>
    <em>Use *bold* and _italic_ (WhatsApp style). In e-mail the markers are removed automatically.</em></div>
  <p class="mc-warn" data-mc-warn ${blank ? '' : 'hidden'}>This message still contains [bracketed text] to fill in before sending.</p>
  <div class="ff"><small>Preview (${wa ? 'WhatsApp' : 'email'})</small><div data-mc-prev>${previewHTML()}</div></div>
  <div class="row mc-send">${wa ? '<button type="button" class="btn-s wa" data-mc="send-wa">Open in WhatsApp</button>' : '<button type="button" class="btn-s pri" data-mc="send-gmail">Open in Gmail</button><button type="button" class="btn-s" data-mc="send-mail">Open in mail app</button>'}
    <button type="button" class="btn-s" data-mc="copy">Copy message</button><button type="button" class="btn-s" data-mc="reset">Reset draft</button></div>
  <p class="mut mc-note">Your message opens ready to send; press Send there. It is then recorded in <b>Messages → History</b>.</p>${C.rec ? historyFor(C.key) : ''}`;
}
function paint() { if (C && C.host && C.host.isConnected) C.host.innerHTML = composerHTML(); }
function mount(host, type, rec) {
  const key = keyOf(type, rec.id), st = rec.status || 'new';
  if (!C || C.key !== key) newComposer(type, rec);
  else if (C.status !== st && !C.dirty) { C.status = st; C.templateId = M.suggestFor(type, st); redraft(); }   // status changed: suggest the matching template
  C.rec = rec; C.host = host; host.innerHTML = composerHTML();
  if (C.focus) { const el = $(`[data-mc="${C.focus.mc}"]`, host); if (el) { el.focus(); if (C.focus.pos != null && el.setSelectionRange) try { el.setSelectionRange(C.focus.pos, C.focus.pos); } catch (_) {} } }
}
function mountAdhoc(host) { if (!C || C.key !== 'adhoc') newComposer('general', null, 'gen_info', 'email'); C.host = host; host.innerHTML = composerHTML(); }
function panelHTML() { return '<section class="mc" id="mcHost" aria-label="Reply"></section>'; }

/* ---------- sending ---------- */
function writeLog(channel, extra) {
  const rec = C.rec, key = rec ? C.key : 'adhoc/' + Date.now();
  return A.db.ref('messages').push(Object.assign({ key, type: C.type, recId: rec ? rec.id : 'adhoc', ref: (rec && rec.ref) || '', name: rec ? rec.fullName || rec.institution || '' : C.ad.name, to: C.to || '', channel, template: C.templateId,
    subject: channel === 'whatsapp' ? '' : C.subject, body: C.body.slice(0, 4000), by: A.user.email, createdAt: A.TS }, extra || {})).catch(A.fail('record the message'));
}
function send(how) {
  if (!C) return;
  if (!C.to.trim()) return A.toast('Add a recipient', C.channel === 'whatsapp' ? 'Enter a WhatsApp number.' : 'Enter an email address.');
  if (M.hasBlanks(C.body) && !confirm('The message still contains [bracketed text]. Send anyway?')) return;
  if (how === 'copy') {
    (navigator.clipboard ? navigator.clipboard.writeText(C.channel === 'whatsapp' ? C.body : M.toEmailText(C.body)) : Promise.reject()).then(() => A.toast('Copied', 'Message copied to the clipboard.'), () => A.toast('Copy failed', 'Select the text and copy it manually.'));
    return;
  }
  let url;
  if (how === 'wa') { const p = M.normPhone(C.to, settings.countryCode); if (p.length < 8) return A.toast('Check the number', 'Enter the WhatsApp number with its country code.'); url = M.waUrl(p, C.body); }
  else if (how === 'gmail') url = M.gmailUrl(C.to.trim(), C.subject, C.body);
  else url = M.mailtoUrl(C.to.trim(), C.subject, C.body);
  window.open(url, how === 'mail' ? '_self' : '_blank', 'noopener');
  writeLog(how === 'wa' ? 'whatsapp' : 'email').then(() => { A.toast('Message opened', 'Recorded in Messages → History.'); });
}

/* ---------- composer events (document-level so they survive re-renders) ---------- */
function wrapSelection(ta, mark) {
  const a = ta.selectionStart, b = ta.selectionEnd, sel = ta.value.slice(a, b) || 'text';
  ta.value = ta.value.slice(0, a) + mark + sel + mark + ta.value.slice(b); ta.focus(); ta.setSelectionRange(a + mark.length, a + mark.length + sel.length);
}
function bulletize(ta) {
  const a = ta.value.lastIndexOf('\n', ta.selectionStart - 1) + 1, b = ta.selectionEnd;
  const seg = ta.value.slice(a, b).split('\n').map(l => (l.startsWith('• ') ? l : '• ' + l)).join('\n');
  ta.value = ta.value.slice(0, a) + seg + ta.value.slice(b); ta.focus();
}
function liveUpdate() {
  if (!C || !C.host) return;
  const prev = $('[data-mc-prev]', C.host), warn = $('[data-mc-warn]', C.host);
  if (prev) prev.innerHTML = previewHTML(); if (warn) warn.hidden = !M.hasBlanks(C.body);
}
document.addEventListener('focusin', e => { if (C && e.target.dataset && e.target.dataset.mc && C.host && C.host.contains(e.target)) C.focus = { mc: e.target.dataset.mc, pos: e.target.selectionStart }; });
document.addEventListener('focusout', e => { if (C && C.host && C.host.contains(e.target)) C.focus = null; });
document.addEventListener('input', e => {
  const t = e.target; if (!C || !t.dataset || !t.dataset.mc || !C.host || !C.host.contains(t)) return;
  const k = t.dataset.mc;
  if (k === 'body') { C.body = t.value; C.dirty = true; C.focus = { mc: 'body', pos: t.selectionStart }; }
  else if (k === 'subject') { C.subject = t.value; C.dirty = true; }
  else if (k === 'to') { C.to = t.value; if (!C.rec) C.ad.to = t.value; }
  else if (k === 'adName') { C.ad.name = t.value; if (!C.dirty) { const keepTo = C.to; redraft(); C.to = keepTo; const b = $('[data-mc=body]', C.host), s = $('[data-mc=subject]', C.host); if (b) b.value = C.body; if (s) s.value = C.subject; } }
  liveUpdate();
});
document.addEventListener('change', e => {
  const t = e.target; if (!C || !t.dataset || !t.dataset.mc || !C.host || !C.host.contains(t)) return;
  if (t.dataset.mc === 'tpl') {
    if (C.dirty && !confirm('Replace your edits with this template?')) { t.value = C.templateId; return; }
    const keepTo = C.to; C.templateId = t.value; redraft(); if (!C.rec) C.to = keepTo; paint();
  } else if (t.dataset.mc === 'ph' && t.value) {
    const ta = $('[data-mc=body]', C.host), val = ctx()[t.value] || ''; const a = ta.selectionStart;
    ta.value = ta.value.slice(0, a) + val + ta.value.slice(ta.selectionEnd); C.body = ta.value; C.dirty = true; t.value = ''; ta.focus(); ta.setSelectionRange(a + val.length, a + val.length); liveUpdate();
  }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mc]'); if (!b || !C || !C.host || !C.host.contains(b) || b.tagName === 'SELECT' || b.tagName === 'INPUT' || b.tagName === 'TEXTAREA') return;
  const k = b.dataset.mc, ta = $('[data-mc=body]', C.host);
  if (k === 'ch') { const keep = C.rec ? null : C.to; C.channel = b.dataset.ch; C.to = C.rec ? recipient() : ''; C.dirty = C.dirty; if (!C.rec) { C.ad.to = ''; } paint(); void keep; }
  else if (k === 'b') { wrapSelection(ta, '*'); C.body = ta.value; C.dirty = true; liveUpdate(); }
  else if (k === 'i') { wrapSelection(ta, '_'); C.body = ta.value; C.dirty = true; liveUpdate(); }
  else if (k === 'bul') { bulletize(ta); C.body = ta.value; C.dirty = true; liveUpdate(); }
  else if (k === 'reset') { redraft(); paint(); }
  else if (k === 'send-wa') send('wa'); else if (k === 'send-gmail') send('gmail'); else if (k === 'send-mail') send('mail'); else if (k === 'copy') send('copy');
});

/* ===================================================================== message centre view */
const TABS = [['outbox', 'Outbox'], ['compose', 'New message'], ['templates', 'Templates'], ['history', 'History'], ['settings', 'Sender details']];
function view(el) {
  const n = pendingCount();
  el.innerHTML = `<div class="mtabs" role="tablist">${TABS.map(([id, label]) => `<button type="button" role="tab" data-mtab="${id}" aria-selected="${tab === id}">${label}${id === 'outbox' && n ? `<em>${n > 99 ? '99+' : n}</em>` : ''}</button>`).join('')}</div><div id="mbody"></div>`;
  const body = $('#mbody', el);
  ({ outbox: outboxTab, compose: composeTab, templates: templatesTab, history: historyTab, settings: settingsTab }[tab])(body);
}
function outboxTab(el) {
  const list = pending();
  el.innerHTML = `<p class="mut" style="margin-bottom:1rem">Every application, enquiry, partnership request, fee request and document upload gets an automatic <b>reply draft</b>. Review it, then send it by WhatsApp or email in one click. Anything you send leaves this list.</p>
  ${list.length ? `<div class="ob-head"><b>${list.length} repl${list.length === 1 ? 'y' : 'ies'} waiting</b><button type="button" class="btn-s" data-m="skipall">Mark all as handled</button></div><div class="ob-list">${list.slice(0, 80).map(([k, r]) => {
      const t = tpl(M.AUTO[k]) || { name: '' }, txt = M.fill(t.body, M.context(k, r, settings)).replace(/\s+/g, ' ').slice(0, 150);
      return `<article class="ob"><div class="ob-i"><b>${esc(A.TYPES[k].title(r))}</b><small>${esc(A.TYPES[k].label)} · ${when(r.createdAt)}${r.email ? ' · ' + esc(r.email) : ''}</small><p><i>${esc(t.name)}:</i> ${esc(txt)}…</p></div>
      <div class="ob-a"><button type="button" class="btn-s wa" data-m="q-wa" data-k="${k}" data-id="${esc(r.id)}" ${r.phone ? '' : 'disabled title="No phone number"'}>WhatsApp</button><button type="button" class="btn-s pri" data-m="q-mail" data-k="${k}" data-id="${esc(r.id)}" ${r.email ? '' : 'disabled title="No email address"'}>Email</button><button type="button" class="btn-s" data-m="review" data-k="${k}" data-id="${esc(r.id)}">Review &amp; edit</button><button type="button" class="btn-s" data-m="skip" data-k="${k}" data-id="${esc(r.id)}">Skip</button></div></article>`;
    }).join('')}</div>${list.length > 80 ? `<p class="mut">Showing the newest 80.</p>` : ''}` : '<div class="empty"><b>All caught up</b><p>New submissions will get a drafted reply here automatically.</p></div>'}`;
}
function composeTab(el) { el.innerHTML = '<div class="card-a"><section class="mc" id="mcHost"></section></div>'; mountAdhoc($('#mcHost', el)); }

/* ----- templates ----- */
function sampleCtx(scope) { const rec = { fullName: 'Ada Okafor', ref: 'CABS-2027-1A2B3C4D', diploma: 'DIP-05 – Diploma in UN SDGs Integration, ESG Compliance & Circular Economy', partner: 'Federal College of Education (Technical), Akoka', credential: 'Standard Academic Diploma', institution: 'University of Lagos', message: 'Do you offer evening classes?' }; return M.context(scope, rec, settings); }
function templatesTab(el) {
  const all = templates();
  if (editing) {
    const t = editing === '__new' ? { id: '', scope: 'general', name: '', subject: '', body: 'Dear {{firstName}},\n\n\n\n{{signature}}', custom: true } : all.find(x => x.id === editing);
    if (!t) { editing = null; return templatesTab(el); }
    const chips = M.PLACEHOLDERS.map(([k, d]) => `<option value="{{${k}}}">${d}</option>`).join('');
    el.innerHTML = `<div class="card-a"><h2>${editing === '__new' ? 'New template' : 'Edit template'}</h2><div class="fgrid2">
      <label class="ff"><small>Template name *</small><input id="tName" value="${esc(t.name)}" maxlength="120"></label>
      <label class="ff"><small>Used for</small><select id="tScope">${Object.entries(SCOPES).map(([k, v]) => `<option value="${k}" ${t.scope === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
      <label class="ff"><small>Email subject</small><input id="tSubj" value="${esc(t.subject)}" maxlength="300"></label>
      <div class="ff"><small>Message</small><div class="fmt"><button type="button" data-te="b"><b>B</b></button><button type="button" data-te="i"><i>I</i></button><button type="button" data-te="bul">• List</button><select data-te="ph" aria-label="Insert placeholder"><option value="">Insert placeholder…</option>${chips}</select></div>
      <textarea id="tBody" rows="16" maxlength="4000">${esc(t.body)}</textarea><em>Placeholders like {{firstName}} are replaced automatically for each recipient. Use *bold* and _italic_.</em></div>
      <div class="ff"><small>Preview with sample details</small><div id="tPrev"></div></div>
      <div class="row"><button type="button" class="btn-s pri" data-te="save">Save template</button><button type="button" class="btn-s" data-te="cancel">Cancel</button>${t.overridden && !t.custom ? '<button type="button" class="btn-s" data-te="reset">Restore original wording</button>' : ''}${t.custom && editing !== '__new' ? '<button type="button" class="btn-s dng" data-te="delete">Delete</button>' : ''}</div></div>`;
    tPreview(); return;
  }
  const groups = Object.keys(SCOPES).map(sc => [sc, all.filter(t => t.scope === sc)]).filter(g => g[1].length);
  el.innerHTML = `<div class="ob-head"><b>${all.length} templates</b><button type="button" class="btn-s pri" data-te="new">+ New template</button></div>` + groups.map(([sc, arr]) => `<h3 class="tg">${SCOPES[sc]}</h3><div class="tlist">${arr.map(t => `<button type="button" class="trow" data-te="edit" data-id="${esc(t.id)}"><b>${esc(t.name)}${M.AUTO[sc] === t.id ? ' <span class="tag">auto-drafted</span>' : ''}${t.overridden ? ' <span class="tag t2">customised</span>' : ''}</b><small>${esc(t.subject)}</small></button>`).join('')}</div>`).join('');
}
function tPreview() { const b = $('#tBody'), p = $('#tPrev'); if (!b || !p) return; const c = sampleCtx($('#tScope').value); p.innerHTML = `<div class="emp"><div class="emp-h"><span><b>Subject:</b> ${esc(M.fill($('#tSubj').value, c))}</span></div><div class="emp-b">${M.toHtml(M.fill(b.value, c))}</div></div>`; }
function saveTemplate() {
  const name = $('#tName').value.trim(), body = $('#tBody').value.trim(); if (!name || !body) return A.toast('Missing details', 'A template needs a name and a message.');
  const id = editing === '__new' ? 'custom_' + Math.random().toString(36).slice(2, 8) : editing;
  A.db.ref('templates/' + id).set({ name, scope: $('#tScope').value, subject: $('#tSubj').value.trim(), body, updatedAt: A.TS }).then(() => { A.toast('Template saved', name); editing = null; A.refresh(); }).catch(A.fail('save the template'));
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-te]'); if (!b || !$('#mbody')) return;
  const k = b.dataset.te, ta = $('#tBody');
  if (k === 'new') { editing = '__new'; A.refresh(); } else if (k === 'edit') { editing = b.dataset.id; A.refresh(); } else if (k === 'cancel') { editing = null; A.refresh(); }
  else if (k === 'save') saveTemplate();
  else if (k === 'reset' && confirm('Restore the original wording of this template?')) A.db.ref('templates/' + editing).remove().then(() => { editing = null; A.refresh(); }).catch(A.fail('restore'));
  else if (k === 'delete' && confirm('Delete this template?')) A.db.ref('templates/' + editing).remove().then(() => { editing = null; A.refresh(); }).catch(A.fail('delete'));
  else if (k === 'b') { wrapSelection(ta, '*'); tPreview(); } else if (k === 'i') { wrapSelection(ta, '_'); tPreview(); } else if (k === 'bul') { bulletize(ta); tPreview(); }
});
document.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.te === 'ph' && t.value) { const ta = $('#tBody'), a = ta.selectionStart; ta.value = ta.value.slice(0, a) + t.value + ta.value.slice(ta.selectionEnd); t.value = ''; ta.focus(); ta.setSelectionRange(a + 4, a + 4); tPreview(); } if (t.id === 'tScope') tPreview(); });
document.addEventListener('input', e => { if (['tBody', 'tSubj'].includes(e.target.id)) tPreview(); });

/* ----- history ----- */
function historyTab(el) {
  const q = histQ.toLowerCase(), rows = log.filter(l => !q || [l.name, l.to, l.ref, l.subject, l.template].join(' ').toLowerCase().includes(q));
  el.innerHTML = `<div class="toolbar"><input id="hq" type="search" placeholder="Search by name, email, reference…" value="${esc(histQ)}" aria-label="Search history"></div><p class="count">${rows.length} of ${log.length} messages</p>
  ${rows.length ? `<div class="hlist">${rows.slice(0, 200).map(l => `<details class="hrow"><summary><span class="hch ${l.channel}">${l.channel === 'whatsapp' ? 'WhatsApp' : l.channel === 'email' ? 'Email' : 'Handled'}</span><b>${esc(l.name || l.to || 'Message')}</b><small>${esc((tpl(l.template) || { name: l.template }).name)} · ${when(l.createdAt)}</small></summary>
    <div class="hbody"><p class="mut">To: ${esc(l.to)}${l.ref ? ' · ' + esc(l.ref) : ''} · by ${esc(l.by || '')}</p>${l.subject ? `<p><b>Subject:</b> ${esc(l.subject)}</p>` : ''}<div class="emp-b">${M.toHtml(l.body || '')}</div>${l.recId && l.recId !== 'adhoc' && A.rows(l.type).some(r => r.id === l.recId) ? `<button type="button" class="btn-s" data-m="open" data-k="${esc(l.type)}" data-id="${esc(l.recId)}">Open record</button>` : ''}</div></details>`).join('')}</div>` : '<div class="empty"><b>No messages yet</b><p>Messages you send from the dashboard are recorded here.</p></div>'}`;
  const q2 = $('#hq'); if (q2 && histQ) { q2.focus(); q2.setSelectionRange(histQ.length, histQ.length); }
}
document.addEventListener('input', e => { if (e.target.id === 'hq' && tab === 'history') { histQ = e.target.value; historyTab($('#mbody')); } });

/* ----- sender details ----- */
function settingsTab(el) {
  const s = settings, f = (id, label, val, area, hint) => `<label class="ff w"><small>${label}</small>${area ? `<textarea id="${id}" rows="${area}" maxlength="1000">${esc(val)}</textarea>` : `<input id="${id}" value="${esc(val)}" maxlength="300">`}${hint ? `<em>${hint}</em>` : ''}</label>`;
  el.innerHTML = `<div class="card-a"><h2>Sender details &amp; fee information</h2><p class="mut" style="margin-bottom:1rem">These details are merged into your templates through placeholders such as {{signature}}, {{feeNote}} and {{paymentInstructions}}.</p>
  ${f('sName', 'Sender name (shown in the e-mail preview)', s.senderName)}${f('sSig', 'Signature (added to every message)', s.signature, 6, 'Use *bold* for emphasis.')}
  ${f('sFee', 'Fee information', s.feeNote, 3, 'Used in “Accepted”, “Tuition & payment” and “Fee details” messages. Add your actual tuition and add-on fees here.')}${f('sFeeLink', 'Fee schedule link (optional)', s.feeLink, 0, 'e.g. a link to the fee schedule PDF.')}
  ${f('sPay', 'Payment instructions', s.paymentInstructions, 4, 'Bank name, account name and number, or payment link.')}
  <div class="fgrid2">${f('sCC', 'Default country code for local WhatsApp numbers', s.countryCode, 0, 'Numbers starting with 0 get this code: 234 Nigeria, 233 Ghana, 44 UK.')}${f('sSite', 'Website address for links (optional)', s.siteUrl, 0, 'Leave blank to use this site automatically (' + esc(M.siteBase({})) + ').')}</div>
  <div class="row"><button type="button" class="btn-s pri" data-m="savesettings">Save details</button></div></div>`;
}

/* ===================================================================== view-level clicks */
function quick(k, id, how) {
  const rec = A.rows(k).find(r => r.id === id); if (!rec) return;
  newComposer(k, rec, M.AUTO[k], how === 'wa' ? 'whatsapp' : 'email'); C.host = null;
  if (how === 'wa' && !rec.phone) return; if (how !== 'wa' && !rec.email) return;
  send(how === 'wa' ? 'wa' : 'gmail');
}
function skip(k, id) {
  const rec = A.rows(k).find(r => r.id === id); if (!rec) return;
  newComposer(k, rec, M.AUTO[k], 'email'); C.host = null;
  writeLog('copy', { template: 'skipped', body: 'Marked as handled without sending.' });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-m],[data-mtab]'); if (!b || !A) return;
  if (b.dataset.mtab) { tab = b.dataset.mtab; editing = null; C = tab === 'compose' ? C : (C && C.key === 'adhoc' ? null : C); return A.refresh(); }
  const k = b.dataset.k, id = b.dataset.id;
  switch (b.dataset.m) {
    case 'q-wa': quick(k, id, 'wa'); break;
    case 'q-mail': quick(k, id, 'gmail'); break;
    case 'review': A.openRecord(k, id); break;
    case 'open': A.setView(k); A.openRecord(k, id); break;
    case 'skip': skip(k, id); break;
    case 'skipall': if (confirm('Mark every waiting reply as handled without sending?')) {
      const up = {}; pending().forEach(([kk, r]) => { const nid = A.db.ref('messages').push().key; up[nid] = { key: keyOf(kk, r.id), type: kk, recId: r.id, ref: r.ref || '', name: r.fullName || r.institution || '', to: '', channel: 'copy', template: 'skipped', subject: '', body: 'Marked as handled without sending.', by: A.user.email, createdAt: A.TS }; });
      A.db.ref('messages').update(up).catch(A.fail('update')); } break;
    case 'savesettings': {
      const v = id => $('#' + id).value.trim();
      A.db.ref('settings/messaging').set({ senderName: v('sName'), signature: v('sSig'), feeNote: v('sFee'), feeLink: v('sFeeLink'), paymentInstructions: v('sPay'), countryCode: v('sCC').replace(/\D/g, '').slice(0, 4) || '234', siteUrl: v('sSite') })
        .then(() => A.toast('Saved', 'Sender details updated.')).catch(A.fail('save')); break; }
  }
});

return { init, view, panelHTML, mount, pendingCount, templates };
})();
