import { SoundManager } from "@/lib/sounds";

/**
 * Sound for the first day's opener, synthesized on the shared context so it
 * honours the sound toggle: a radio tuning in to 90,0 instead of bare beeps.
 * Times are seconds from start and mirror Day1Boot's tick timeline.
 */

export interface Lyd {
  stop: () => void;
}

/** Two seconds of white noise, reused as a looping static bed. */
function stoy(ctx: AudioContext): AudioBuffer {
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function klikk(ctx: AudioContext, ut: AudioNode, t: number, hz: number) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(hz * 1.5, t + 0.08);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.18, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  o.connect(g).connect(ut);
  o.start(t);
  o.stop(t + 0.2);
}

function klang(ctx: AudioContext, ut: AudioNode, t: number, hz: number) {
  for (const [f, v] of [
    [hz, 0.16],
    [hz * 2, 0.05],
  ] as const) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(g).connect(ut);
    o.start(t);
    o.stop(t + 1.7);
  }
}

/** Static bed + heterodyne whistle; returns nodes to automate and a master gain. */
function radio(ctx: AudioContext) {
  const t0 = ctx.currentTime + 0.05;
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const kilde = ctx.createBufferSource();
  kilde.buffer = stoy(ctx);
  kilde.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  const stoyGain = ctx.createGain();
  kilde.connect(filter).connect(stoyGain).connect(master);

  const fløyte = ctx.createOscillator();
  fløyte.type = "sine";
  const fløyteGain = ctx.createGain();
  fløyteGain.gain.value = 0;
  fløyte.connect(fløyteGain).connect(master);

  kilde.start(t0);
  fløyte.start(t0);
  const stopp = (t: number) => {
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(0, t + 0.35);
    // A skip after the scheduled end calls this again; a second stop is harmless.
    try {
      kilde.stop(t + 0.4);
      fløyte.stop(t + 0.4);
    } catch {
      /* already stopped */
    }
  };
  return { t0, master, filter, stoyGain, fløyte, fløyteGain, stopp };
}

/** Day1Boot (~13.5 s): connect 1 s, sweep 2.5 s, four channels 2 s each, hold 2 s. */
export function tuneIn(): Lyd | null {
  const ctx = SoundManager.context();
  if (!ctx) return null;
  const r = radio(ctx);
  const { t0, master, filter, stoyGain, fløyte, fløyteGain } = r;
  const s = (x: number) => t0 + x;
  const vol = SoundManager.getSfxVolume();

  master.gain.setValueAtTime(0, s(0));
  master.gain.linearRampToValueAtTime(0.9 * vol, s(0.6));

  // Connect: wide, rough static.
  filter.frequency.setValueAtTime(1800, s(0));
  filter.Q.setValueAtTime(0.4, s(0));
  stoyGain.gain.setValueAtTime(0.35, s(0));

  // Sweep 85,0 → 90,0: the whistle glides down to zero beat, static narrows.
  fløyte.frequency.setValueAtTime(1400, s(1));
  fløyte.frequency.exponentialRampToValueAtTime(60, s(3.4));
  fløyteGain.gain.setValueAtTime(0, s(1));
  fløyteGain.gain.linearRampToValueAtTime(0.07, s(1.3));
  fløyteGain.gain.linearRampToValueAtTime(0.0, s(3.5));
  filter.frequency.setValueAtTime(1800, s(1));
  filter.frequency.exponentialRampToValueAtTime(900, s(3.5));
  filter.Q.linearRampToValueAtTime(2.5, s(3.5));
  stoyGain.gain.linearRampToValueAtTime(0.12, s(3.5));

  // Locked: a soft settle, then one click per channel as it comes in.
  klikk(ctx, master, s(3.5), 660);
  for (let i = 0; i < 4; i++) klikk(ctx, master, s(3.6 + i * 2), 520 + i * 90);
  stoyGain.gain.linearRampToValueAtTime(0.05, s(11));

  // Carrier line: a quiet two-note chime, then everything fades for Julius.
  klang(ctx, master, s(11.6), 587.33);
  klang(ctx, master, s(12.0), 880);
  master.gain.setValueAtTime(0.9 * vol, s(12.6));
  master.gain.linearRampToValueAtTime(0, s(13.6));
  r.stopp(s(13.7));

  return { stop: () => r.stopp(ctx.currentTime) };
}

/** Day1Tail (4 s): steady carrier, a slip to 85,0 at 1.5–2.5 s, back to stable. */
export function bærebølgeSlipp(): Lyd | null {
  const ctx = SoundManager.context();
  if (!ctx) return null;
  const r = radio(ctx);
  const { t0, master, filter, stoyGain, fløyte, fløyteGain } = r;
  const s = (x: number) => t0 + x;
  const vol = SoundManager.getSfxVolume();

  master.gain.setValueAtTime(0, s(0));
  master.gain.linearRampToValueAtTime(0.7 * vol, s(0.3));
  filter.frequency.setValueAtTime(900, s(0));
  filter.Q.setValueAtTime(2.5, s(0));
  stoyGain.gain.setValueAtTime(0.06, s(0));

  // The slip: static swells and the whistle wobbles off frequency.
  stoyGain.gain.setValueAtTime(0.06, s(1.5));
  stoyGain.gain.linearRampToValueAtTime(0.3, s(1.7));
  filter.Q.setValueAtTime(2.5, s(1.5));
  filter.Q.linearRampToValueAtTime(0.5, s(1.7));
  fløyte.frequency.setValueAtTime(90, s(1.5));
  fløyte.frequency.linearRampToValueAtTime(900, s(1.8));
  fløyte.frequency.linearRampToValueAtTime(700, s(2.2));
  fløyteGain.gain.setValueAtTime(0, s(1.5));
  fløyteGain.gain.linearRampToValueAtTime(0.06, s(1.7));
  // Back on 90,0.
  fløyte.frequency.exponentialRampToValueAtTime(60, s(2.6));
  fløyteGain.gain.linearRampToValueAtTime(0, s(2.6));
  stoyGain.gain.linearRampToValueAtTime(0.05, s(2.7));
  filter.Q.linearRampToValueAtTime(2.5, s(2.7));
  klikk(ctx, master, s(2.7), 660);
  master.gain.setValueAtTime(0.7 * vol, s(3.4));
  master.gain.linearRampToValueAtTime(0, s(4));
  r.stopp(s(4.1));

  return { stop: () => r.stopp(ctx.currentTime) };
}
