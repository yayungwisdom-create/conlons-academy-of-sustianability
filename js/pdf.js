/* Builds a branded PDF copy of an application. Needs jsPDF (loaded from cdnjs). */
window.CABS_PDF = function (rows, ref, title, when) {
  const J = window.jspdf;
  if (!J) { window.print(); return; }
  const p = new J.jsPDF({ unit: 'mm', format: 'a4' });
  p.setFillColor(14, 35, 88); p.rect(0, 0, 210, 36, 'F');
  p.setFillColor(184, 147, 74); p.rect(0, 36, 210, 1.6, 'F');
  p.setTextColor(255); p.setFont('times', 'bold').setFontSize(18).text('Conlons Academy of Business & Sustainability', 14, 16);
  p.setFont('helvetica', 'normal').setFontSize(10).text((title || 'Application Form') + '   |   Ref: ' + ref, 14, 26);
  let y = 52;
  rows.forEach(([k, v]) => {
    p.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(27, 107, 60).text(String(k).toUpperCase(), 14, y);
    p.setFont('helvetica', 'normal').setFontSize(11).setTextColor(17, 27, 51);
    const l = p.splitTextToSize(String(v || '-'), 182);
    p.text(l, 14, y + 6); y += l.length * 5.5 + 11;
    if (y > 270) { p.addPage(); y = 20; }
  });
  p.setDrawColor(225, 228, 218).line(14, y, 196, y);
  p.setFontSize(9).setTextColor(86, 97, 122).text('Submitted ' + (when || new Date().toLocaleString()) + '. Keep this reference number for all enquiries: ' + ref, 14, y + 8);
  p.save('CABS-' + ref + '.pdf');
};
