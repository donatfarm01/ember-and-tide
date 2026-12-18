// Tiny synthesized sound: no audio files, just WebAudio oscillators shaped
// into card snaps, lane clashes and a win flourish. Starts on first input,
// as browsers require, and stays silent if audio is unavailable.
let context = null;

function ensureContext() {
  if (!context) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    context = new Factory();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, start, length, type = "sine", gain = 0.12) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const at = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

export const sounds = {
  pick() { tone(660, 0, 0.09, "triangle", 0.07); },
  play() { tone(330, 0, 0.12, "triangle", 0.12); tone(495, 0.05, 0.14, "triangle", 0.1); },
  clash() { tone(140, 0, 0.22, "sawtooth", 0.09); tone(90, 0.02, 0.28, "square", 0.06); },
  hurt() { tone(220, 0, 0.2, "sawtooth", 0.08); tone(165, 0.09, 0.26, "sawtooth", 0.08); },
  heal() { tone(523, 0, 0.16, "sine", 0.09); tone(784, 0.1, 0.22, "sine", 0.09); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.34, "triangle", 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.36, "triangle", 0.11)); },
};
