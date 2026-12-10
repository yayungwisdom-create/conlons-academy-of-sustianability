/* Message templates and helpers for the admin "Messages" centre.
 * Formatting: *bold* and _italic_ (same as WhatsApp). For e-mail the markers are removed automatically.
 * Placeholders such as {{firstName}} are replaced with the recipient's details when a draft is created. */
window.CABS_MSG = (() => {
'use strict';

const SIGNATURE = 'Kind regards,\n*Admissions Office*\nConlons Academy of Business and Sustainability\nWhatsApp: +233 200 833 688 | +44 7544 975 680\nEmail: conlonsacademy@gmail.com\nwww.conlonsacademy.com';
const DEFAULT_SETTINGS = {
  senderName: 'Admissions Office, Conlons Academy of Business and Sustainability',
  signature: SIGNATURE,
  feeNote: 'Our Admissions Office will confirm the exact tuition and optional upgrade fees for your chosen pathway.',
  feeLink: '',
  paymentInstructions: 'Payment details will be sent to you by the Admissions Office.',
  countryCode: '234',
  siteUrl: ''
};

const PLACEHOLDERS = [
  ['firstName', 'First name'], ['fullName', 'Full name'], ['ref', 'Reference number'], ['diploma', 'Diploma (code and title)'], ['diplomaCode', 'Diploma code'], ['diplomaTitle', 'Diploma title'],
  ['partner', 'Partner institution'], ['credential', 'Credential / add-on'], ['institution', 'Institution'], ['country', 'Country'], ['message', 'Their message'],
  ['uploadLink', 'Document upload link'], ['applyLink', 'Application link'], ['programmesLink', 'Programmes link'], ['feeNote', 'Fee information'], ['feeLink', 'Fee schedule link'], ['paymentInstructions', 'Payment instructions'],
  ['phone1', 'WhatsApp Ghana'], ['phone2', 'WhatsApp UK'], ['signature', 'Signature'], ['date', "Today's date"]
];

/* scope: which inbox a template belongs to ('general' = anyone). */
const DEFAULTS = [
  { id: 'app_received', scope: 'applications', name: 'Application received', subject: 'We have received your application ({{ref}})',
    body: `Dear {{firstName}},\n\nThank you for applying to Conlons Academy of Business and Sustainability. We have received your application for the *{{diploma}}* (March 2027 cohort).\n\n*Your reference number:* {{ref}}\nPlease quote it in every message to us.\n\n*What happens next*\n• Our Admissions Office will review your application and reply within two working days.\n• If any supporting documents are outstanding, we will send you a secure upload link.\n\nIf you have any questions, reply to this message or WhatsApp us on {{phone1}} or {{phone2}}.\n\n{{signature}}` },
  { id: 'app_docs', scope: 'applications', name: 'Request supporting documents (upload link)', subject: 'Please submit your supporting documents ({{ref}})',
    body: `Dear {{firstName}},\n\nTo complete your application ({{ref}}) for the *{{diplomaCode}}*, please submit the following documents:\n• A valid student ID or national ID\n• Your academic certificate(s) and/or transcript\n• A recent CV and a passport photograph\n\n*Upload them securely here:* {{uploadLink}}\n(PDF, DOC, DOCX, JPG or PNG, up to 5 MB each.)\n\nPlease upload them as soon as possible so that we can finalise your admission. Reply to this message if you have any difficulty.\n\n{{signature}}` },
  { id: 'app_docs_reminder', scope: 'applications', name: 'Reminder: documents still outstanding', subject: 'Reminder: documents needed for your application ({{ref}})',
    body: `Dear {{firstName}},\n\nThis is a friendly reminder that we are still waiting for your supporting documents for application *{{ref}}* ({{diplomaCode}}).\n\n*Upload them here:* {{uploadLink}}\n\nIf you have already sent them by another route, please let us know and ignore this message.\n\n{{signature}}` },
  { id: 'app_review', scope: 'applications', name: 'Application under review', subject: 'Your application is under review ({{ref}})',
    body: `Dear {{firstName}},\n\nYour application ({{ref}}) for the *{{diploma}}* is now under review by our Admissions team. We will update you as soon as a decision has been made.\n\nThank you for your patience.\n\n{{signature}}` },
  { id: 'app_accepted', scope: 'applications', name: 'Accepted: offer of admission', subject: 'Congratulations: your offer of admission ({{ref}})',
    body: `Dear {{firstName}},\n\nCongratulations! We are delighted to inform you that your application has been *successful*. You have been accepted to undertake the *{{diploma}}* in the March 2027 cohort.\n\n*Pathway:* {{partner}}\n*Certificate option:* {{credential}}\n*Reference:* {{ref}}\n\n*Next steps*\n• Confirm your acceptance by replying to this message.\n• Fees: {{feeNote}} {{feeLink}}\n• Payment: {{paymentInstructions}}\n• Please check the spelling of your legal name by Week 4; certificates are printed from this register.\n• Full tuition and exam clearance is due by Week 9.\n\nWe will send your orientation and class access details before teaching begins. Welcome to Conlons Academy.\n\n{{signature}}` },
  { id: 'app_waitlisted', scope: 'applications', name: 'Waitlisted', subject: 'Your application has been waitlisted ({{ref}})',
    body: `Dear {{firstName}},\n\nThank you for applying for the *{{diploma}}*. Your application ({{ref}}) has been placed on our *waiting list* for the March 2027 cohort. We will contact you immediately if a place becomes available.\n\nIn the meantime, you are welcome to explore our other diplomas: {{programmesLink}}\n\n{{signature}}` },
  { id: 'app_rejected', scope: 'applications', name: 'Not successful (rejection)', subject: 'Update on your application ({{ref}})',
    body: `Dear {{firstName}},\n\nThank you for your interest in the *{{diploma}}* and for the time you took to apply (reference {{ref}}).\n\nAfter careful review, we are unfortunately unable to offer you a place in the March 2027 cohort. We appreciate your interest in Conlons Academy and would be glad to receive an application from you for a future cohort, or for another of our 14 diplomas: {{programmesLink}}\n\nWe wish you every success.\n\n{{signature}}` },
  { id: 'app_fees', scope: 'applications', name: 'Tuition & payment details', subject: 'Tuition and payment details ({{ref}})',
    body: `Dear {{firstName}},\n\nFurther to your application ({{ref}}) for the *{{diplomaCode}}*, please find the fee and payment information below.\n\n*Fees:* {{feeNote}}\n{{feeLink}}\n\n*How to pay:* {{paymentInstructions}}\n\nPlease use *{{ref}}* as your payment reference and send us your proof of payment by reply.\n\n{{signature}}` },
  { id: 'app_name_check', scope: 'applications', name: 'Legal name verification (Week 4)', subject: 'Please verify your legal name ({{ref}})',
    body: `Dear {{firstName}},\n\nYour certificate will be printed directly from our Legal Name Registry. Please confirm that *{{fullName}}* is spelt exactly as it should appear on your certificate, or tell us the correction needed. The verification deadline is Week 4.\n\n{{signature}}` },

  { id: 'enq_received', scope: 'enquiries', name: 'Enquiry received', subject: 'Thank you for contacting Conlons Academy',
    body: `Dear {{firstName}},\n\nThank you for contacting Conlons Academy of Business and Sustainability. We have received your message and a member of our Admissions team will reply within two working days.\n\n_Your message:_ "{{message}}"\n\nFor a faster response you can also WhatsApp us on {{phone1}} or {{phone2}}.\n\n{{signature}}` },
  { id: 'enq_reply', scope: 'enquiries', name: 'Reply to an enquiry', subject: 'Re: your enquiry to Conlons Academy',
    body: `Dear {{firstName}},\n\nThank you for your enquiry.\n\n[Write your answer here]\n\nYou can explore all 14 diplomas here: {{programmesLink}} and apply here: {{applyLink}}\n\n{{signature}}` },

  { id: 'mou_received', scope: 'mou', name: 'Partnership enquiry received', subject: 'Thank you for your partnership enquiry ({{institution}})',
    body: `Dear {{fullName}},\n\nThank you for your interest in a partnership between *{{institution}}* and Conlons Academy of Business and Sustainability. Your enquiry has been passed to the Office of the Academic Director.\n\nWe will contact you shortly with the academic MOU pack and to arrange an introductory call. If you have a preferred time, please reply with two options.\n\n{{signature}}` },
  { id: 'mou_pack', scope: 'mou', name: 'MOU pack & next steps', subject: 'Academic MOU pack for {{institution}}',
    body: `Dear {{fullName}},\n\nFollowing your enquiry, we are pleased to share the next steps towards an MOU between *{{institution}}* and Conlons Academy:\n• An introductory call with our Academic Director\n• Review of the 14-diploma catalogue: {{programmesLink}}\n• Draft MOU terms, covering delivery, quality assurance and revenue sharing\n\n[Attach or link the MOU pack here]\n\nPlease let us know your availability for a call.\n\n{{signature}}` },

  { id: 'fee_received', scope: 'prospectus', name: 'Thanks for requesting fee details', subject: 'Fee details for the March 2027 cohort',
    body: `Dear {{firstName}},\n\nThank you for requesting our fee details. Here is the information for the March 2027 cohort:\n\n{{feeNote}}\n{{feeLink}}\n\nOptional Conlons Executive or Advanced Certificate add-ons carry an additional fee.\n\nWhen you are ready, you can apply online: {{applyLink}}\nBrowse the 14 diplomas: {{programmesLink}}\n\nIf you have any questions, WhatsApp us on {{phone1}} or {{phone2}}.\n\n{{signature}}` },

  { id: 'docs_received', scope: 'uploads', name: 'Documents received', subject: 'We have received your documents ({{ref}})',
    body: `Dear {{firstName}},\n\nThank you. We have received the documents you uploaded for application *{{ref}}*. Our Admissions team will review them and contact you if anything else is needed.\n\n{{signature}}` },
  { id: 'docs_incomplete', scope: 'uploads', name: 'Documents unclear / incomplete', subject: 'Further documents needed ({{ref}})',
    body: `Dear {{firstName}},\n\nThank you for your upload for application *{{ref}}*. Unfortunately we need clearer or additional documents:\n\n[List what is needed]\n\nPlease upload them here: {{uploadLink}}\n\n{{signature}}` },

  { id: 'gen_blank', scope: 'general', name: 'Blank message', subject: 'Conlons Academy of Business and Sustainability',
    body: `Dear {{firstName}},\n\n\n\n{{signature}}` },
  { id: 'gen_info', scope: 'general', name: 'Information about our diplomas', subject: 'Conlons Academy: 14 diplomas, March 2027 cohort',
    body: `Dear {{firstName}},\n\nThank you for your interest in Conlons Academy of Business and Sustainability. We offer 14 UK-benchmarked, 12-week Academic Diplomas, delivered 10 weeks online with 2 campus meetings, for the March 2027 cohort.\n\n• Explore the diplomas: {{programmesLink}}\n• Apply online: {{applyLink}}\n\nWe would be glad to answer any questions.\n\n{{signature}}` },
  { id: 'gen_invite', scope: 'general', name: 'Invitation to apply', subject: 'You are invited to apply: March 2027 cohort',
    body: `Dear {{firstName}},\n\nAdmissions are open for the March 2027 cohort at Conlons Academy of Business and Sustainability. We would be delighted to receive your application.\n\n*Apply here:* {{applyLink}}\n\nIf you need help choosing a diploma, reply to this message and we will guide you.\n\n{{signature}}` },
];

/* Which template drafts automatically when something arrives, and which one suits each status. */
const AUTO = { applications: 'app_received', enquiries: 'enq_received', mou: 'mou_received', prospectus: 'fee_received', uploads: 'docs_received' };
const BY_STATUS = { applications: { new: 'app_received', reviewing: 'app_review', accepted: 'app_accepted', waitlisted: 'app_waitlisted', rejected: 'app_rejected' }, enquiries: { new: 'enq_received', replied: 'enq_reply' }, mou: { new: 'mou_received', replied: 'mou_pack' }, prospectus: { new: 'fee_received' }, uploads: { new: 'docs_received', reviewed: 'docs_received' } };
const suggestFor = (type, status) => (BY_STATUS[type] && BY_STATUS[type][status || 'new']) || AUTO[type] || 'gen_blank';

/* ---------- merging ---------- */
const TITLES = /^(dr|prof|professor|mr|mrs|ms|miss|engr|eng|chief|rev|pastor|hon|alhaji|alhaja|barr)\.?$/i;
const trimEmpty = s => s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
function fill(text, ctx) {
  let out = String(text || '');
  for (let i = 0; i < 3; i++) out = out.replace(/\{\{(\w+)\}\}/g, (_, k) => (ctx[k] != null ? String(ctx[k]) : ''));   // run again so {{signature}} can itself hold placeholders
  return trimEmpty(out);
}
function siteBase(settings) {
  let b = (settings && settings.siteUrl) || new URL('../', location.href).href;
  if (!b.endsWith('/')) b += '/'; return b;
}
function context(type, rec, settings, extra) {
  const s = Object.assign({}, DEFAULT_SETTINGS, settings || {}), r = rec || {}, base = siteBase(s);
  const name = (extra && extra.name) || r.fullName || '', dip = r.diploma || '', parts = dip.split(' – ');
  const words = name.trim().split(/\s+/).filter(Boolean); while (words.length > 1 && TITLES.test(words[0])) words.shift();
  return Object.assign({
    firstName: words[0] || 'there', fullName: name || 'there', ref: r.ref || '', diploma: dip || 'your chosen diploma', diplomaCode: parts[0] || 'your chosen diploma', diplomaTitle: parts.slice(1).join(' – ') || dip,
    partner: r.partner || 'your chosen partner institution', credential: r.credential || 'Standard Academic Diploma', institution: r.institution || 'your institution', country: r.country || '', message: (r.message || '').replace(/\s+/g, ' ').slice(0, 300),
    uploadLink: base + 'documents.html' + (r.ref ? '?ref=' + encodeURIComponent(r.ref) : ''), applyLink: base + 'apply.html', programmesLink: base + 'programmes.html',
    feeNote: s.feeNote, feeLink: s.feeLink, paymentInstructions: s.paymentInstructions, phone1: '+233 200 833 688', phone2: '+44 7544 975 680', signature: s.signature,
    date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  }, extra || {});
}

/* ---------- formatting ---------- */
const escHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toEmailText = t => String(t).replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,:;!?]|$)/g, '$1$2').replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,:;!?]|$)/g, '$1$2');
function toHtml(t) {
  let h = escHtml(t);
  h = h.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,:;!?]|$)/g, '$1<b>$2</b>').replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,:;!?]|$)/g, '$1<i>$2</i>');
  h = h.replace(/(https?:\/\/[^\s<]+)/g, '<u>$1</u>').replace(/\[([^\]]{3,})\]/g, '<mark>[$1]</mark>');
  return h.replace(/\n/g, '<br>');
}
const hasBlanks = t => /\[[^\]\n]{3,}\]/.test(t);
function normPhone(raw, cc) {
  let d = String(raw || '').replace(/[^\d+]/g, ''); if (!d) return '';
  if (d.startsWith('+')) return d.slice(1);
  if (d.startsWith('00')) return d.slice(2);
  if (d.startsWith('0')) return (cc || '234') + d.slice(1);
  return d;
}
const enc = encodeURIComponent;
const mailtoUrl = (to, subject, body) => `mailto:${to}?subject=${enc(subject)}&body=${enc(toEmailText(body))}`;
const gmailUrl = (to, subject, body) => `https://mail.google.com/mail/?view=cm&fs=1&to=${enc(to)}&su=${enc(subject)}&body=${enc(toEmailText(body))}`;
const waUrl = (phone, body) => `https://wa.me/${phone}?text=${enc(body)}`;

return { DEFAULTS, DEFAULT_SETTINGS, PLACEHOLDERS, AUTO, suggestFor, fill, context, siteBase, toEmailText, toHtml, hasBlanks, normPhone, mailtoUrl, gmailUrl, waUrl, escHtml };
})();
