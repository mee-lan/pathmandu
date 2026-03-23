let ctx = null;
function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}
function tone(freq, type, dur, vol = 0.2, delay = 0) {
  try {
    const c = getCtx();
    const o = c.createOscillator();
    const g = c.createGain();
    o.connect(g); g.connect(c.destination);
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime + delay);
    g.gain.setValueAtTime(0, c.currentTime + delay);
    g.gain.linearRampToValueAtTime(vol, c.currentTime + delay + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + dur);
    o.start(c.currentTime + delay);
    o.stop(c.currentTime + delay + dur + 0.05);
  } catch(e) {}
}

export const sounds = {
  visitAstar: () => tone(500 + Math.random()*200, 'sine', 0.07, 0.06),
  visitBfs:   () => tone(250 + Math.random()*100, 'triangle', 0.07, 0.06),
  pathStep:   (i) => tone(300 + i*25, 'sine', 0.1, 0.18),
  click:      () => tone(700, 'sine', 0.05, 0.2),
  select:     () => { tone(440, 'sine', 0.1, 0.3); tone(660, 'sine', 0.1, 0.25, 0.1); },
  cheese:     () => {
    [523,659,784,659,1047].forEach((f,i) => tone(f,'sine',0.25,0.45,i*0.11));
  },
  fail:       () => { tone(200,'sawtooth',0.4,0.3); tone(150,'sawtooth',0.5,0.3,0.2); },
};
