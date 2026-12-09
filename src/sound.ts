let audioCtx: AudioContext | null = null;

export function playTone(
  enabled: boolean,
  freq: number,
  duration = 0.06,
  type: OscillatorType = "sine",
  volume = 0.08
): void {
  if (!enabled || typeof window === "undefined") return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") void audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function playCelebration(enabled: boolean): void {
  playTone(enabled, 523.25, 0.1, "triangle", 0.1);
  setTimeout(() => playTone(enabled, 659.25, 0.1, "triangle", 0.1), 90);
  setTimeout(() => playTone(enabled, 783.99, 0.2, "triangle", 0.12), 180);
}
