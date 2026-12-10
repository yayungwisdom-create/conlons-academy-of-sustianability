/* Public forms: applications, enquiries, partnership requests, fee requests and document uploads.
   Records go to Firebase Realtime Database (instantly visible in the admin dashboard); files go to Firebase Storage. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CFG = window.CABS_CONFIG || {};
const NODE = { application: 'applications', enquiry: 'enquiries', mou: 'mou', prospectus: 'prospectus', documents: 'uploads' };
const TITLE = { application: 'New Application', enquiry: 'Website Enquiry', mou: 'Partnership (MOU) Enquiry', prospectus: 'Fee Schedule Request', documents: 'Documents Uploaded' };
const LABEL = { fullName: 'Full legal name', email: 'Email', phone: 'WhatsApp / phone', institution: 'Current school / university / employer', country: 'Country of residence', sponsorship: 'Sponsorship', partner: 'Partner institution / pathway', diploma: 'Academic diploma', credential: 'Credential', attendance: 'Attendance mode', goal: 'Career goal / enquiry', message: 'Message' };
const MAX_BYTES = 5 * 1024 * 1024, MAX_FILES = 6;
const MIME = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };

const clean = s => String(s || '').replace(/[<>`]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1500);
const rid = () => 'CABS-' + new Date().getFullYear() + '-' + Array.from(crypto.getRandomValues(new Uint8Array(4)), b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
const ext = n => (n.split('.').pop() || '').toLowerCase();
const kb = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB';

/* ---------- dropzone ---------- */
function setupDropzone(zone) {
  const input = $('input[type=file]', zone), list = $('.dz-list', zone), err = $('.dz-err', zone), files = [];
  const say = m => { err.textContent = m; err.hidden = !m; };
  const paint = () => {
    list.innerHTML = files.map((f, i) => `<li><span><b>${esc(f.name)}</b><small>${kb(f.size)}</small></span><button type="button" data-rm="${i}" aria-label="Remove ${esc(f.name)}">&times;</button></li>`).join('');
    zone.classList.toggle('has', files.length > 0);
  };
  const add = fl => {
    const problems = [];
    [...fl].forEach(f => {
      if (!MIME[ext(f.name)]) problems.push(`${f.name}: unsupported type`);
      else if (f.size > MAX_BYTES) problems.push(`${f.name}: larger than 5 MB`);
      else if (files.length >= MAX_FILES) problems.push(`Only ${MAX_FILES} files at a time`);
      else if (!files.some(x => x.name === f.name && x.size === f.size)) files.push(f);
    });
    say([...new Set(problems)].join(' · ')); paint();
  };
  $('.dz-pick', zone).addEventListener('click', () => input.click());
  input.addEventListener('change', () => { add(input.files); input.value = ''; });
  list.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { files.splice(+b.dataset.rm, 1); paint(); say(''); } });
  ['dragenter', 'dragover'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.remove('over'); }));
  zone.addEventListener('drop', e => add(e.dataTransfer.files));
  zone.files = files; zone.say = say; zone.reset = () => { files.length = 0; paint(); say(''); };
}

/* ---------- Firebase Storage ---------- */
async function uploadFiles(ref, files, onStep) {
  if (!window.firebase || !firebase.storage) throw new Error('storage-unavailable');
  const out = [];
  for (let i = 0; i < files.length; i++) {
    const f = files[i], safe = (Date.now().toString(36) + '-' + f.name).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 100), path = 'uploads/' + ref + '/' + safe, type = MIME[ext(f.name)];
    onStep(`Uploading ${i + 1} of ${files.length}…`);
    await timeout(firebase.storage().ref(path).put(f, { contentType: type }), 90000);
    out.push({ name: f.name.slice(0, 120), path, size: f.size, type });
  }
  return out;
}

/* ---------- forms ---------- */
$$('.dz').forEach(setupDropzone);
$$('form[data-form]').forEach(form => {
  const type = form.dataset.form, host = form.closest('.fcard') || form.parentNode, zone = $('.dz', form);
  const out = $('.msg-slot', host) || host.insertBefore(Object.assign(document.createElement('div'), { className: 'msg-slot', 'aria-live': 'polite' }), form);
  const opened = Date.now();
  const show = (cls, html) => { out.innerHTML = `<div class="msg ${cls}" role="${cls === 'er' ? 'alert' : 'status'}">${html}</div>`; out.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  const mailLink = () => `<a href="mailto:${esc(CFG.notifyEmail || '')}">${esc(CFG.notifyEmail || '')}</a>`;

  if (type === 'documents') { const r = new URLSearchParams(location.search).get('ref'); if (r && form.elements.ref) form.elements.ref.value = r.toUpperCase(); }

  const flag = el => {
    const f = el.closest('.fld'); if (!f) return;
    const bad = !el.checkValidity(); f.classList.toggle('bad', bad); let e = $('.err', f);
    if (bad) { if (!e) { e = document.createElement('small'); e.className = 'err'; f.appendChild(e); } e.textContent = el.validationMessage; } else if (e) e.remove();
  };
  $$('input,select,textarea', form).forEach(el => {
    el.addEventListener('blur', () => el.value && flag(el));
    el.addEventListener('input', () => el.closest('.fld')?.classList.contains('bad') && flag(el));
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const fields = $$('input:not([type=file]),select,textarea', form);
    const bad = fields.filter(el => !el.checkValidity()); fields.forEach(flag);
    if (bad.length) { bad[0].focus(); return show('er', 'Please complete the highlighted fields and try again.'); }
    if (zone && zone.querySelector('[data-required]') && !zone.files.length) { zone.say('Please add at least one document.'); return zone.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    if (form.elements.website.value || Date.now() - opened < 2500) return show('er', 'Submission blocked. Please try again.');
    const key = 'cabs_last_' + type, last = +localStorage.getItem(key) || 0;
    if (type !== 'documents' && Date.now() - last < 45000) return show('er', 'You have just submitted this form. Please wait a minute before sending another.');
    const db = window.CABS_DB && window.CABS_DB();
    if (!db) return show('er', `We could not connect to our admissions system. Check your internet connection and reload the page, or email ${mailLink()}.`);

    const data = {};
    fields.forEach(el => {
      if (!el.name || el.name === 'website') return;
      if (el.type === 'checkbox') { if (el.checked) data[el.name] = true; } else if (el.value.trim()) data[el.name] = clean(el.value);
    });
    const files = zone ? zone.files.slice() : [];
    const ref = type === 'documents' ? String(data.ref).toUpperCase() : rid();
    delete data.ref;
    const btn = $('button[type=submit]', form), label = btn.innerHTML, busy = t => { btn.innerHTML = `<span class="spin"></span> ${t}`; };
    btn.disabled = true; busy('Sending…');

    let docs = [], docsFailed = false;
    if (files.length) {
      try { docs = await uploadFiles(ref, files, busy); }
      catch (_) { docsFailed = true; if (type === 'documents') { btn.disabled = false; btn.innerHTML = label; return show('er', `We could not upload your files right now. Please email them to ${mailLink()} quoting ${esc(ref)}.`); } }
    }
    const rec = Object.assign({}, data, { ref, status: 'new', seen: false, createdAt: firebase.database.ServerValue.TIMESTAMP });
    if (type === 'documents') rec.files = docs; else if (docs.length) rec.documents = docs;
    try {
      busy('Sending…');
      await timeout(db.ref(NODE[type]).push(rec), 15000);
      try { localStorage.setItem(key, Date.now()); } catch (_) {}
      notify(type, ref, data, docs);
      form.reset(); form.hidden = true; zone && zone.reset();
      success(type, ref, data, docs, docsFailed);
    } catch (err) {
      btn.disabled = false; btn.innerHTML = label;
      show('er', /permission/i.test(err.message || '') ? 'Your submission was refused by the server. Please check your details and try again, or contact us directly.' : `We could not confirm that your form was sent. Please check your connection and try again, or email ${mailLink()}.`);
    }
  });

  /* e-mail copy to the admissions inbox (+ optional auto-reply to the sender); never blocks the submission */
  function notify(t, ref, data, docs) {
    if (!CFG.notifyEmail) return;
    const mail = Object.assign({}, data, { declared: data.declared ? 'Yes' : undefined, Reference: ref, Documents: docs.length ? docs.map(d => d.name).join(', ') : undefined,
      _subject: `${TITLE[t]} - ${data.fullName || ref} (${ref})`, _template: 'table', _captcha: 'false' });
    if (CFG.autoReply && data.email && t !== 'documents') {
      mail._replyto = data.email;
      mail._autoresponse = `Dear ${(data.fullName || '').split(' ')[0] || 'applicant'}, thank you for contacting Conlons Academy of Business and Sustainability. We have received your ${t === 'application' ? 'application' : t === 'prospectus' ? 'request for fee details' : 'message'} (reference ${ref}). Our Admissions Office will reply within two working days. You can also reach us on WhatsApp: +233 200 833 688 or +44 7544 975 680.`;
    }
    fetch('https://formsubmit.co/ajax/' + CFG.notifyEmail, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(mail), keepalive: true, referrerPolicy: 'no-referrer' }).catch(() => {});
  }

  function success(t, ref, data, docs, docsFailed) {
    const first = esc((data.fullName || '').split(' ')[0]);
    const intro = { application: 'Your application has been received by the Admissions Office.', prospectus: 'Your request for the fee schedule has been received.', mou: 'Your partnership enquiry has been received by our leadership team.', documents: `${docs.length} document${docs.length === 1 ? '' : 's'} received for your application.` }[t] || 'Your message has been received by the Admissions Office.';
    const warn = docsFailed ? `<p style="margin-top:.8rem"><b>Your documents could not be uploaded online.</b> Please email them to ${mailLink()} quoting your reference, or retry on the <a href="documents.html?ref=${esc(ref)}">document upload page</a>.</p>` : '';
    show('ok', `<h3>Thank you, ${first}.</h3><p>${intro} Our team has been notified and will reply within two working days.</p><p style="margin-top:1rem">Your reference number<br><span class="ref">${esc(ref)}</span></p>${warn}` +
      (t === 'application' ? `<p class="btnrow" style="margin-top:1rem"><button class="btn btn-green" id="dl" type="button">Download my application (PDF)</button>${docs.length || docsFailed ? '' : `<a class="btn btn-out" href="documents.html?ref=${esc(ref)}">Upload documents</a>`}</p>` : '') +
      '<p style="margin-top:1rem"><a href="index.html">Back to home</a></p>');
    const dl = $('#dl');
    if (dl) dl.addEventListener('click', () => {
      const rows = Object.keys(LABEL).filter(k => data[k]).map(k => [LABEL[k], data[k]]);
      if (docs.length) rows.push(['Documents uploaded', docs.map(d => d.name).join(', ')]);
      window.CABS_PDF(rows, ref, 'Application Form · March 2027 Intake');
    });
  }
});
})();
