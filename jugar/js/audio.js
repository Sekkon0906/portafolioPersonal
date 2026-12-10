/* Sonidos de la consola: sintetizados con Web Audio (sin archivos).
   Apagado por defecto; la preferencia se guarda en localStorage. */
const KEY = 'jmo_sound';
let ctx = null;
let on = false;
try { on = localStorage.getItem(KEY) === '1'; } catch (e) {}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'square', vol = 0.05, at = 0, slide = 0 } = {}) {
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
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sound = {
  get on() { return on; },
  set(value) {
    on = value;
    try { value ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch (e) {}
    if (on) audio();
  },
  move()   { tone(660, 0.05, { vol: 0.035 }); },
  select() { tone(520, 0.06); tone(1040, 0.09, { at: 0.06 }); },
  back()   { tone(440, 0.1, { slide: 0.5, vol: 0.04 }); },
  chime() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.12, { at: i * 0.09, vol: 0.045 }));
    tone(1046.5, 0.5, { at: 0.36, type: 'triangle', vol: 0.05 });
  },
};
