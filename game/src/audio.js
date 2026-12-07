// All sounds are synthesized with WebAudio: no audio files, nothing fetched.
// A short thump for a kick, a two-tone whistle, a rising cheer for a goal,
// and a soft click for the menus. Everything is silent until the player first
// interacts, which is when the browser allows audio to start.
export function makeAudio() {
  let context = null;
  let muted = false;
  let cheerNodes = [];

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, seconds, type, gainValue, when = 0) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  function noise(seconds, gainValue, when = 0, lowpass = 1200) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const t0 = ctx.currentTime + when;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t0);
    cheerNodes.push(source);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    kick(power) {
      noise(0.09, 0.25 + 0.45 * Math.min(1, power), 0, 500);
      tone(150 + 90 * Math.min(1, power), 0.1, 'sine', 0.3);
    },
    whistle(long = false) {
      tone(2350, long ? 0.7 : 0.28, 'square', 0.08);
      tone(2350, long ? 0.7 : 0.28, 'square', 0.08, long ? 0.8 : 0.32);
      if (long) tone(2350, 0.7, 'square', 0.08, 1.6);
    },
    goal() {
      // A crowd swell: noise rising, then a little brass-ish fanfare.
      noise(1.6, 0.5, 0, 2400);
      noise(1.2, 0.3, 0.15, 3200);
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => tone(freq, 0.5, 'triangle', 0.16, 0.12 * i));
    },
    click() {
      tone(880, 0.06, 'sine', 0.12);
    },
    bounce() {
      tone(220, 0.05, 'sine', 0.08);
    },
  };
}
