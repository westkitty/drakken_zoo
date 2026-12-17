// Gridsaint's acoustic identity: a mains-frequency electrical hum with harmonics, a slow current
// tremolo, and dry crackles when it discharges into a district. No roar; it is infrastructure.
// Level follows distance to the specimen and how much of the test city is energised.
export const GRIDSAINT_POSITION = Object.freeze({ x: -134, y: 43, z: 136 });
export const HEARING_RANGE = 170;

export function gridsaintLevel(distance, litFraction) {
  const proximity = Math.max(0, 1 - distance / HEARING_RANGE);
  return proximity * proximity * (0.25 + 0.75 * Math.max(0, Math.min(1, litFraction)));
}

export function createGridsaintVoice(ctx, destination = ctx.destination) {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(destination);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 340;
  filter.Q.value = 2;
  filter.connect(master);
  const voices = [[50, 'sawtooth', 0.5], [100, 'square', 0.12], [150, 'sawtooth', 0.08], [49.4, 'sine', 0.35]].map(([f, type, level]) => {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.value = f; g.gain.value = level;
    osc.connect(g).connect(filter); osc.start();
    return osc;
  });
  // Current tremolo: a slow throb in the hum.
  const lfo = ctx.createOscillator(), depth = ctx.createGain();
  lfo.frequency.value = 0.7; depth.gain.value = 0.18;
  const trem = ctx.createGain(); trem.gain.value = 1;
  lfo.connect(depth).connect(trem.gain); lfo.start();
  filter.disconnect(); filter.connect(trem).connect(master);
  // Crackle: short bursts of filtered noise.
  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate), data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (Math.random() < 0.12 ? 1 : 0.15);
  let level = 0;
  return {
    setLevel(distance, litFraction) {
      level = gridsaintLevel(distance, litFraction);
      master.gain.setTargetAtTime(level * 0.09, ctx.currentTime, 0.3);
    },
    crackle() {
      if (level <= 0.001) return;
      const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), env = ctx.createGain();
      src.buffer = noise; band.type = 'bandpass'; band.frequency.value = 2200 + Math.random() * 1800; band.Q.value = 0.8;
      const now = ctx.currentTime;
      env.gain.setValueAtTime(0, now); env.gain.linearRampToValueAtTime(level * 0.35, now + 0.01); env.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      src.connect(band).connect(env).connect(destination);
      src.start(now); src.stop(now + 0.4);
    },
    get level() { return level; },
    dispose() { for (const o of voices) o.stop(); lfo.stop(); master.disconnect(); }
  };
}
