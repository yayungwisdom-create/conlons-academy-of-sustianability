/* "Download prospectus & handbook": builds a printable copy of the whole catalogue in the browser. */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FACNAME = { I: 'Faculty I: Corporate Integrity, Stewardship & Strategic Governance', II: 'Faculty II: Sustainability, Agribusiness & Enterprise Innovation', III: 'Faculty III: Artificial Intelligence, Digital Resilience & Analytics', IV: 'Faculty IV: Project Execution, Logistics & Human Capital' };

function buildHTML() {
  const partners = (window.CABS_PARTNERS || []).map(p => `<div class="box"><b>${esc(p.name)}</b> (${esc(p.status)}, ${esc(p.region)})<br>Primary award: ${esc(p.certificateTitle)}. ${esc(p.certificateIssuer)}<br><small>${esc(p.upgradeNote)}</small></div>`).join('');
  const list = window.DIPLOMAS || [];
  const dips = list.map(d => `<div class="box avoid"><div class="code">${esc(d.code)} | ${esc(FACNAME[d.facultyCode] || '')}</div><h3>${esc(d.title)}</h3>
    ${d.marketGap ? `<p><b>Market gap bridged:</b> ${esc(d.marketGap)} ${esc(d.bridgeSolution || '')}</p>` : ''}<p><b>Target profile:</b> ${esc(d.target)}</p><p><b>Learning outcomes:</b> ${esc(d.outcomes)}</p><p><b>Assessment:</b> ${esc(d.assessment)}</p>
    <ol>${(d.modules || []).map((m, i) => `<li>Week ${i + 1}: ${esc(m)}</li>`).join('')}</ol></div>`).join('');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Conlons Academy: March 2027 Prospectus &amp; Student Handbook</title><style>
  body{font:14px/1.55 Georgia,serif;color:#1e293b;max-width:900px;margin:0 auto;padding:28px}h1,h2,h3{color:#0e2358;font-family:Georgia,serif}
  .banner{background:#0e2358;color:#fff;padding:24px;border-radius:10px;border-bottom:5px solid #b8934a;margin-bottom:24px}.banner h1{color:#fff;margin:0 0 6px;font-size:26px}.meta{font:12px Arial,sans-serif;color:#e0c98f}
  p,li,small,.box{font-family:Arial,sans-serif;font-size:12.5px}.box{border:1px solid #d6dbe6;border-radius:8px;padding:12px 14px;margin-bottom:10px}.avoid{break-inside:avoid}.code{font:700 11px Arial,sans-serif;color:#14532e}
  h3{margin:4px 0 6px;font-size:16px}ol{margin:6px 0 0 18px;columns:2;column-gap:22px;font-size:11.5px}@media print{body{padding:0}}</style></head><body>
  <div class="banner"><div class="meta">ADMISSIONS OPEN: MARCH 2027 COHORT · WWW.CONLONSACADEMY.COM</div><h1>Conlons Academy of Business and Sustainability Ltd</h1><p style="margin:0;color:#fff">Master Prospectus &amp; Student Handbook: ${list.length} recognised 12-week Academic Diplomas</p>
  <p style="margin:8px 0 0;color:#dbe3f6">Registered office: No. 77 Ajewole Street, Off Governors Road, Ikotun Egbe, Lagos, Nigeria<br>Email: conlonsacademy@gmail.com · WhatsApp: +233 200 833 688 | +44 7544 975 680</p></div>
  <h2>1. Partner institutions &amp; certification pathways</h2>${partners}
  <h2>2. Delivery architecture &amp; grading</h2><p><b>12-week structure:</b> 10 weeks of 100% online teaching (evenings and weekends) plus 2 in-person campus meetings (Week 11 final examination and defence; Week 12 graduation). Approved distance and overseas candidates may sit Week 11 through secure live online proctoring.</p>
  <p><b>Grading bands:</b> Distinction (70–100%), Merit (60–69%), Credit (50–59%), Pass (40–49%), Referral (below 40%, one re-sit within 14 days). <b>Attendance:</b> minimum 75% of live lectures.</p>
  <h2>3. Complete catalogue &amp; weekly modules</h2>${dips}</body></html>`;
}

const load = src => new Promise(done => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = done; document.head.appendChild(s); });
let dlg = null;
async function open() {
  if (!window.CABS_PARTNERS) await load('js/partners-data.js');
  if (!window.DIPLOMAS) await load('js/programmes-data.js');
  if (!dlg) {
    dlg = document.createElement('dialog'); dlg.className = 'pm'; dlg.setAttribute('aria-labelledby', 'pm-t');
    dlg.innerHTML = `<h2 id="pm-t">March 2027 prospectus &amp; handbook</h2><p>The complete Conlons Academy prospectus: all 14 academic diplomas, all 140 weekly modules, partner certificate pathways, the 12-week calendar and the grading rubrics.</p>
    <div class="pm-a"><button type="button" class="btn btn-navy" data-pm="print">Open printable copy (save as PDF)</button><button type="button" class="btn btn-out" data-pm="file">Download as a file</button><button type="button" class="btn btn-line-d" data-pm="x">Close</button></div>
    <p class="fine">Want the tuition and optional upgrade fees too? <a href="index.html#fees">Request the fee schedule</a>.</p>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('click', e => {
      const a = e.target.closest('[data-pm]'); if (e.target === dlg || (a && a.dataset.pm === 'x')) return dlg.close();
      if (!a) return;
      const html = buildHTML();
      if (a.dataset.pm === 'file') {
        const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' })), l = document.createElement('a');
        l.href = url; l.download = 'Conlons-Academy-March-2027-Prospectus-Handbook.html'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
      } else {
        const w = window.open('', '_blank'); if (!w) return alert('Please allow pop-ups to open the printable copy.');
        w.document.open(); w.document.write(html); w.document.close(); setTimeout(() => { w.focus(); w.print(); }, 400);
      }
    });
  }
  dlg.showModal();
}
document.addEventListener('click', e => { if (e.target.closest('[data-prospectus]')) open(); });
})();
