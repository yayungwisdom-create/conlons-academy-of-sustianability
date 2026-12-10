/* Two-minute diploma showcase (home page): one slide per diploma, plus an optional synthesised anthem (Tone.js, loaded only on request). */
(() => {
'use strict';
const stage = document.getElementById('stage'); if (!stage) return;
const $ = id => document.getElementById(id);
const SLIDE_MS = 7000, TICK = 100;
const ALT = 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1400&q=75';
const FAC = { I: 'Faculty I: Corporate Integrity, Stewardship & Strategic Governance', II: 'Faculty II: Sustainability, Agribusiness & Enterprise Innovation', III: 'Faculty III: Artificial Intelligence, Digital Resilience & Analytics', IV: 'Faculty IV: Project Execution, Logistics & Human Capital' };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let slides = [], idx = 0, elapsed = 0, playing = false, timer = null, inView = false, userPaused = reduce;

function build() {
  const list = window.DIPLOMAS || [];
  slides = [
    { badge: 'March 2027 admissions open', fac: 'Nigeria · Ghana · United Kingdom · Global', title: `Close the skills gap. Graduate with ${list.length} industry-ready diplomas.`,
      gap: 'University degrees alone leave graduates struggling with workplace trust, family business continuity, AI adoption, ESG mandates and execution skills.',
      bridge: `Conlons Academy delivers ${list.length} UK-benchmarked 12-week diplomas online with FCE (Technical), Akoka and upcoming partner universities, without disrupting your timetable.`,
      image: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1400&q=75', meta: ['10 weeks online + 2 campus visits', 'Active partner: FCE (Technical), Akoka', 'Optional Executive / Advanced Certificate'] },
    ...list.map(d => ({ badge: `${d.code} · ${d.expectation || ''}`, fac: FAC[d.facultyCode] || '', title: d.title, gap: d.marketGap || d.target, bridge: d.bridgeSolution || d.outcomes, image: d.image, code: d.code,
      meta: ['12 weeks (120–200 notional learning hours)', '10 structured modules + UK QAA rubrics', 'Partner diploma + optional Exec/Adv certificate'] })),
    { badge: 'Apply today · March 2027 cohort', fac: 'Multi-partner pathways across Africa and the UK', title: 'Step into your next career level with dual credentials.',
      gap: 'Waiting until after graduation puts you behind peers who already hold verified governance, AI, agribusiness and project credentials.',
      bridge: 'Apply now through Federal College of Education (Technical), Akoka, or pre-register for upcoming Nigerian, Ghanaian and UK partner universities.',
      image: ALT, meta: ['WhatsApp: +233 200 833 688 | +44 7544 975 680', 'Email: conlonsacademy@gmail.com', 'Upload credentials directly online'] }
  ];
  $('stTotal').textContent = mmss(slides.length * SLIDE_MS / 1000);
  $('stDots').innerHTML = slides.map((_, i) => `<button type="button" aria-label="Go to slide ${i + 1}"></button>`).join('');
}
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function show(i, keepTime) {
  idx = (i + slides.length) % slides.length; if (!keepTime) elapsed = 0;
  const s = slides[idx], img = $('stImg');
  img.dataset.tried = ''; img.style.display = ''; img.classList.remove('kb'); void img.offsetWidth;
  img.src = s.image; img.dataset.alt = ALT; img.classList.add('kb');
  $('stBadge').textContent = s.badge; $('stFac').textContent = s.fac; $('stTitle').textContent = s.title; $('stGap').textContent = s.gap; $('stBridge').textContent = s.bridge;
  $('stMeta').innerHTML = s.meta.map(m => `<li>${m.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</li>`).join('');
  $('stCta').innerHTML = `<a class="btn btn-gold btn-sm" href="apply.html${s.code ? '?p=' + s.code : ''}">Apply for March 2027</a>` + (s.code ? `<a class="btn btn-line btn-sm" href="programmes.html#${s.code}">Inspect 10-week modules</a>` : '');
  $('stCount').textContent = `Slide ${idx + 1} of ${slides.length}`;
  [...$('stDots').children].forEach((d, k) => d.classList.toggle('on', k === idx));
  stage.classList.remove('swap'); void stage.offsetWidth; stage.classList.add('swap');
  progress();
}
function progress() {
  const total = slides.length * SLIDE_MS, pos = idx * SLIDE_MS + elapsed, pct = Math.min(100, pos / total * 100);
  $('stFill').style.width = pct + '%'; $('stTrack').setAttribute('aria-valuenow', Math.round(pct)); $('stTime').textContent = mmss(pos / 1000);
}
function tick() { elapsed += TICK; if (elapsed >= SLIDE_MS) show(idx + 1); else progress(); }
function run(on) {
  playing = on && inView && !document.hidden;
  clearInterval(timer); if (playing) timer = setInterval(tick, TICK);
  const b = $('stPlay'); b.setAttribute('aria-label', userPaused ? 'Play showcase' : 'Pause showcase');
  b.innerHTML = userPaused ? '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
}
const sync = () => run(!userPaused);

$('stPrev').onclick = () => show(idx - 1);
$('stNext').onclick = () => show(idx + 1);
$('stPlay').onclick = () => { userPaused = !userPaused; sync(); };
$('stDots').onclick = e => { const i = [...$('stDots').children].indexOf(e.target.closest('button')); if (i >= 0) show(i); };
$('stTrack').onclick = e => { const r = $('stTrack').getBoundingClientRect(); show(Math.floor((e.clientX - r.left) / r.width * slides.length)); };
$('stFull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (stage.requestFullscreen) stage.requestFullscreen(); };
document.addEventListener('visibilitychange', sync);
new IntersectionObserver(es => { inView = es[0].isIntersecting; sync(); }, { threshold: .35 }).observe(stage);
document.addEventListener('keydown', e => { if (!stage.contains(document.activeElement)) return; if (e.key === 'ArrowRight') show(idx + 1); if (e.key === 'ArrowLeft') show(idx - 1); });

/* ---------- optional anthem ("Unstoppable Rise", 116 BPM, D major: Bm - G - D - A) ---------- */
let parts = null, music = false, loading = false;
function loadTone() {
  return window.Tone ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
}
function compose() {
  const limiter = new Tone.Limiter(-2).toDestination(), vol = new Tone.Volume(-5).connect(limiter);
  const hall = new Tone.Reverb({ decay: 3.4, wet: .34 }).connect(vol), warm = new Tone.Filter(3400, 'lowpass').connect(hall);
  const piano = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: .015, decay: .38, sustain: .3, release: 1.1 } }).connect(warm); piano.volume.value = -6;
  const strings = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: .7, decay: .5, sustain: .8, release: 2 } }).connect(hall); strings.volume.value = -13;
  const echo = new Tone.FeedbackDelay('8n.', .25).connect(hall);
  const lead = new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: .01, decay: .24, sustain: .22, release: .7 } }).connect(echo); lead.volume.value = -8;
  const bass = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: .02, decay: .25, sustain: .55, release: .5 } }).connect(vol); bass.volume.value = -10;
  const kick = new Tone.MembraneSynth({ pitchDecay: .035, octaves: 4, envelope: { attack: .004, decay: .2, sustain: .01, release: .18 } }).connect(vol); kick.volume.value = -13;
  const shaker = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: .002, decay: .045, sustain: 0 } }).connect(new Tone.Filter(6500, 'highpass').connect(vol)); shaker.volume.value = -24;
  Tone.Transport.bpm.value = 116;
  const chords = [['B3', 'D4', 'F#4', 'B4', 'B2', 'F#3', 'D4', 'B1'], ['G3', 'B3', 'D4', 'G4', 'G2', 'D3', 'B3', 'G1'], ['D4', 'F#4', 'A4', 'D5', 'D3', 'A3', 'F#4', 'D2'], ['A3', 'C#4', 'E4', 'A4', 'A2', 'E3', 'C#4', 'A1']];
  const chordEvents = []; chords.forEach((c, bar) => {
    const notes = c.slice(0, 4), pad = c.slice(4, 7), b = c[7];
    chordEvents.push([`${bar}:0:0`, { notes, pad, bass: b }], [`${bar}:1:2`, { notes: notes.slice(0, 3).map((n, i) => notes[i + 1] || n).slice(0, 3) }], [`${bar}:2:2`, { notes }]);
  });
  const chordLoop = new Tone.Part((t, v) => { piano.triggerAttackRelease(v.notes, '4n', t, .75); if (v.pad) strings.triggerAttackRelease(v.pad, '1m', t, .48); if (v.bass) bass.triggerAttackRelease(v.bass, '2n.', t, .78); }, chordEvents);
  chordLoop.loop = true; chordLoop.loopEnd = '4m';
  const mel = [['0:0:0', 'F#5', '8n'], ['0:0:2', 'A5', '8n'], ['0:1:0', 'B5', '4n'], ['0:2:2', 'A5', '8n'], ['0:3:0', 'F#5', '4n'], ['1:0:0', 'G5', '8n'], ['1:0:2', 'B5', '8n'], ['1:1:0', 'D6', '4n'], ['1:2:2', 'B5', '8n'], ['1:3:0', 'A5', '4n'],
    ['2:0:0', 'F#5', '8n'], ['2:0:2', 'A5', '8n'], ['2:1:0', 'D6', '4n.'], ['2:2:2', 'C#6', '8n'], ['2:3:0', 'A5', '4n'], ['3:0:0', 'E5', '8n'], ['3:0:2', 'A5', '8n'], ['3:1:0', 'C#6', '4n'], ['3:2:2', 'B5', '8n'], ['3:3:0', 'A5', '4n']];
  const melLoop = new Tone.Part((t, v) => lead.triggerAttackRelease(v.n, v.d, t, .72), mel.map(([t, n, d]) => [t, { n, d }])); melLoop.loop = true; melLoop.loopEnd = '4m';
  const rhythm = new Tone.Part((t, v) => { if (v === 'K') kick.triggerAttackRelease('D1', '8n', t, .55); else shaker.triggerAttackRelease('16n', t, .4); },
    [['0:0:0', 'K'], ['0:0:2', 'S'], ['0:1:0', 'S'], ['0:1:2', 'K'], ['0:2:0', 'K'], ['0:2:2', 'S'], ['0:3:0', 'S'], ['0:3:2', 'S']]); rhythm.loop = true; rhythm.loopEnd = '1m';
  return [chordLoop, melLoop, rhythm];
}
function paintSound() {
  const b = $('stSound'); b.setAttribute('aria-pressed', music);
  b.querySelector('span').textContent = loading ? 'Loading…' : music ? 'Mute anthem' : 'Play inspiring anthem';
  b.classList.toggle('on', music);
}
$('stSound').onclick = async () => {
  if (loading) return;
  try {
    if (music) { Tone.Transport.stop(); parts.forEach(p => p.stop()); music = false; return paintSound(); }
    loading = true; paintSound(); await loadTone(); await Tone.start();
    parts = parts || compose(); parts.forEach(p => p.start(0)); Tone.Transport.start(); music = true;
    if (userPaused) { userPaused = false; sync(); }
  } catch (_) { music = false; } finally { loading = false; paintSound(); }
};

addEventListener('cabs:catalogue', () => { const keep = idx; build(); show(Math.min(keep, slides.length - 1), true); });
build(); show(0); sync(); paintSound();
})();
