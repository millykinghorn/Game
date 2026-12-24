// Level 2: split the G. Hold to drink, release to stop.
const START = 0.12, TARGET = 0.46, TOLERANCE = 0.018; // depths down the glass: 0 = rim, 1 = base
const $ = (id) => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d');
let W, H, state, level, tip, rate, pints = 0, last = 0, t = 0;

function resize() {
  const r = window.devicePixelRatio || 1;
  W = window.innerWidth; H = window.innerHeight;
  cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0);
}
function pour() {
  state = 'ready'; level = START; tip = 0; pints++;
  rate = 0.13 + Math.random() * 0.06; // varies per pint, so counting seconds won't work
  $('head').textContent = 'Split the G';
  $('again').classList.add('hidden');
}

const mix = (a, b, k) => a + (b - a) * k;
const PROFILE = [[0, .50], [.2, .52], [.45, .42], [.65, .36], [.9, .36], [1, .38]];
function width(u) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [a, x] = PROFILE[i - 1], [b, y] = PROFILE[i];
    if (u <= b) return mix(x, y, (u - a) / (b - a));
  }
  return .38;
}
// where depth u of the glass sits on screen: upright on the bar, or tipped towards your mouth
function at(u) {
  const h = Math.min(H * .7, W * 1.1), base = h * .55, k = tip * tip * (3 - 2 * tip);
  return { h, y: mix(H * .9 - h + u * h, H * .96 - u * H * .5, k), w: width(u) * base * mix(1, 2.1 - 1.3 * u, k) };
}
function band(from, to, fill) {
  if (to <= from) return;
  g.beginPath();
  for (let i = 0; i <= 24; i++) { const p = at(mix(from, to, i / 24)); g.lineTo(W / 2 - p.w, p.y); }
  for (let i = 24; i >= 0; i--) { const p = at(mix(from, to, i / 24)); g.lineTo(W / 2 + p.w, p.y); }
  g.closePath(); g.fillStyle = fill; g.fill();
}
function oval(u, fill, stroke) {
  const p = at(u);
  g.beginPath(); g.ellipse(W / 2, p.y, p.w, p.w * mix(.1, .28, tip), 0, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 3; g.stroke(); }
}
function carabiner(x, y, r) {
  g.save(); g.translate(x, y); g.rotate(.35); g.scale(r, r);
  g.strokeStyle = '#d9a441'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = .2; g.beginPath(); // the body: a D shape, open down one side
  g.moveTo(.36, -.5); g.bezierCurveTo(.34, -1.08, -.52, -1.08, -.52, -.45);
  g.lineTo(-.38, .5); g.bezierCurveTo(-.3, 1.02, .42, 1.02, .42, .45); g.stroke();
  g.lineWidth = .09; g.beginPath(); g.moveTo(.42, .45); g.lineTo(.36, -.5); g.stroke(); // the gate
  g.restore();
}
// our own label: a serif G whose middle bar sits exactly on the target depth
function label() {
  const a = 1 - tip * 3; if (a <= 0) return;
  const p = at(TARGET), r = p.h * .085, x = W / 2, y = p.y;
  g.save(); g.globalAlpha = a; g.strokeStyle = g.fillStyle = '#f3e6c8';
  g.lineWidth = r * .24; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 1.72); g.stroke();
  g.fillRect(x + r * .1, y - r * .09, r * 1.2, r * .18);   // crossbar serif
  g.fillRect(x + r * .76, y, r * .36, r * .82);            // upright
  g.fillRect(x + r * .58, y - r * 1.02, r * .14, r * .46); // top serif
  g.font = `bold ${r * .62}px Georgia, serif`; g.textAlign = 'center';
  g.fillText('GAY STOUT', x, y + r * 2);
  carabiner(x, y - r * 2.3, r);
  g.restore();
}

function draw() {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#24121f'); bg.addColorStop(.68, '#5a2c2a'); bg.addColorStop(.7, '#6b3d1f'); bg.addColorStop(1, '#2b160c');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = i % 3 ? 'rgba(255,179,71,.14)' : 'rgba(255,79,163,.14)';
    g.beginPath(); g.arc((i * 137) % W, H * .08 + (i * 71) % (H * .4), 14 + (i % 4) * 9, 0, 7); g.fill();
  }
  band(0, 1, 'rgba(220,235,255,.14)');
  // tipped, the liquid lies towards your mouth and draws back as you drink
  const slosh = Math.sin(t * 9) * .012 * tip;
  const edge = mix(1, Math.max(0, .95 - (level - START) * 1.5) + slosh, tip);
  const top = mix(level, 0, tip);
  const foam = mix(.07, .08, tip);
  if (tip < .5) { band(level, 1, '#120807'); band(level - .07, level, '#e6d3ae'); oval(level - .07, '#f2e3c2'); }
  else { band(top, edge, '#160a08'); band(Math.max(0, edge - foam), edge, '#e6d3ae'); oval(edge, '#d9c39a'); }
  label();
  oval(1, null, 'rgba(255,255,255,.35)');
  oval(0, null, 'rgba(255,255,255,.75)');
  for (const side of [-1, 1]) {
    g.beginPath();
    for (let i = 0; i <= 30; i++) { const p = at(i / 30); g.lineTo(W / 2 + side * p.w, p.y); }
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.stroke();
  }
}

function result() {
  const off = level - TARGET, win = Math.abs(off) <= TOLERANCE;
  state = 'done';
  $('head').textContent = win ? 'You split the G' : off < 0 ? 'Not far enough' : 'Too far';
  $('text').textContent = win ? `Perfect, on pint number ${pints}.`
    : Math.abs(off) < .06 ? 'So close. Try a fresh pint.' : 'Have another go with a fresh pint.';
  $('again').classList.remove('hidden');
}
function update(dt) {
  t += dt;
  if (state === 'drinking') {
    tip = Math.min(1, tip + dt * 2.5);
    if (tip === 1) level = Math.min(1, level + rate * dt);
  } else if (state === 'lowering') {
    tip = Math.max(0, tip - dt * 2.5);
    if (tip === 0) { if (level > START) result(); else state = 'ready'; }
  }
}
const sip = () => { if (state === 'ready') state = 'drinking'; };
const stop = () => { if (state === 'drinking') state = 'lowering'; };
cv.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.setPointerCapture(e.pointerId); sip(); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, stop);
window.addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); if (!e.repeat) sip(); } });
window.addEventListener('keyup', (e) => { if (e.code === 'Space') stop(); });
window.addEventListener('blur', stop);
window.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('resize', resize);
const intro = $('text').textContent;
$('again').addEventListener('click', () => { $('again').blur(); pour(); $('text').textContent = intro; });
function frame(now) {
  update(Math.min(.05, (now - last) / 1000 || 0)); last = now; draw(); requestAnimationFrame(frame);
}
resize(); pour(); requestAnimationFrame(frame);
