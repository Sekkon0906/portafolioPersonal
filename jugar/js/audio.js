/* Sonidos de la consola: sintetizados con Web Audio (sin archivos).
   Apagado por defecto; la preferencia se guarda en localStorage. */
const KEY = 'jmo_sound';
let ctx = null;
let on = false;
try { on = localStorage.getItem(KEY) === '1'; } catch (e) {}

let master = null;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    // volumen general audible y sin saturar
    const comp = ctx.createDynamicsCompressor();
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}

/* El navegador solo deja sonar audio después de un gesto del usuario:
   al primer clic o tecla se crea/desbloquea el contexto. */
const unlock = () => {
  if (!on) return;
  const a = audio();
  if (a && a.state === 'running') {
    ['pointerdown', 'keydown', 'touchstart'].forEach(ev => removeEventListener(ev, unlock, true));
  }
};
['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, unlock, true));

function tone(freq, dur, { type = 'square', vol = 0.16, at = 0, slide = 0 } = {}) {
  if (!on) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/* Ladrido: dos golpes de onda áspera que caen de tono, con un poco de ruido
   filtrado para la "rasposidad". */
function woof(at = 0, pitch = 1) {
  if (!on) return;
  const a = audio(); if (!a) return;
  const t = a.currentTime + at;
  const osc = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(420 * pitch, t);
  osc.frequency.exponentialRampToValueAtTime(190 * pitch, t + .13);
  f.type = 'lowpass'; f.frequency.value = 1500; f.Q.value = 6;
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(.32, t + .012);
  g.gain.exponentialRampToValueAtTime(.0001, t + .16);
  osc.connect(f).connect(g).connect(master);
  osc.start(t); osc.stop(t + .18);
  const len = Math.floor(a.sampleRate * .09), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const n = a.createBufferSource(), ng = a.createGain(), bp = a.createBiquadFilter();
  n.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.2; ng.gain.value = .12;
  n.connect(bp).connect(ng).connect(master); n.start(t);
}

/* Tecla: un clic corto de ruido agudo, cada uno un poco distinto. */
function click() {
  if (!on) return;
  const a = audio(); if (!a || a.state !== 'running') return;
  const t = a.currentTime;
  const len = Math.floor(a.sampleRate * .018), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const n = a.createBufferSource(), g = a.createGain(), hp = a.createBiquadFilter();
  n.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 2200 + Math.random() * 1800;
  g.gain.value = .22 + Math.random() * .1;
  n.connect(hp).connect(g).connect(master); n.start(t);
}

export const sound = {
  key() { click(); },
  bark() { woof(0, 1); woof(.2, 1.08); },
  get on() { return on; },
  set(value) {
    on = value;
    try { value ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch (e) {}
    if (on) { audio(); }
  },
  hover()  { tone(990, 0.03, { vol: 0.07, type: 'triangle' }); },
  move()   { tone(660, 0.06, { vol: 0.12 }); },
  select() { tone(520, 0.06); tone(1040, 0.09, { at: 0.06 }); },
  back()   { tone(440, 0.1, { slide: 0.5, vol: 0.14 }); },
  tab()    { tone(880, 0.04, { vol: 0.10, type: 'triangle' }); tone(1320, 0.05, { at: 0.04, vol: 0.10, type: 'triangle' }); },
  open() {
    [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.08, { at: i * 0.05, vol: 0.14 }));
    tone(1046.5, 0.22, { at: 0.2, type: 'triangle', vol: 0.16 });
  },
  chime() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.12, { at: i * 0.09, vol: 0.16 }));
    tone(1046.5, 0.5, { at: 0.36, type: 'triangle', vol: 0.18 });
  },
};
