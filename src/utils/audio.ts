// Zero-latency Web Audio API sound effects + Web Speech API Japanese pronunciation

let audioCtx: AudioContext | null = null;
let cachedJaVoice: SpeechSynthesisVoice | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function loadJaVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  if (cachedJaVoice) return cachedJaVoice;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  // Prefer natural Japanese voices
  const preferred =
    voices.find((v) => v.lang === 'ja-JP' && /google|kyoko|otoya|nanami|haruka/i.test(v.name)) ||
    voices.find((v) => v.lang === 'ja-JP') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('ja'));
  if (preferred) cachedJaVoice = preferred;
  return preferred || null;
}

// Pre-warm voices list on browsers that populate asynchronously
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedJaVoice = null;
    loadJaVoice();
  };
}

export function triggerHaptic(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported environments
    }
  }
}

export function playTapSound(enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch {
    // Ignore audio context errors
  }
}

export function playCorrectSound(streak = 1, enabled = true): void {
  triggerHaptic([20, 30, 30]);
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    // Pitch subtly climbs with streak for a deeply rewarding combo feel
    const semitoneBoost = Math.min(Math.max(streak - 1, 0), 7);
    const ratio = Math.pow(2, semitoneBoost / 24); // gentle half-semitone steps

    const notes = [523.25 * ratio, 659.25 * ratio]; // C5 -> E5 harmonic chime
    if (streak >= 3) {
      notes.push(783.99 * ratio); // Add G5 sparkle on combo!
    }

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const oscHarm = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      oscHarm.type = 'sine';
      oscHarm.frequency.setValueAtTime(freq * 2, start);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.18, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

      osc.connect(gain);
      oscHarm.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      oscHarm.start(start);
      osc.stop(start + 0.3);
      oscHarm.stop(start + 0.3);
    });
  } catch {
    // Ignore errors
  }
}

export function playWrongSound(enabled = true): void {
  triggerHaptic([45, 35, 45]);
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [260, 205]; // Soft warm descending thud (never harsh)

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.9, start + 0.14);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.17);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.19);
    });
  } catch {
    // Ignore errors
  }
}

export function playCompleteSound(passed = true, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const chord = passed
      ? [523.25, 659.25, 783.99, 1046.5] // bright C major fanfare
      : [440, 523.25, 659.25];

    chord.forEach((freq, idx) => {
      const start = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  } catch {
    // Ignore errors
  }
}

export function speakJapanese(
  text: string,
  options?: { rate?: number; enabled?: boolean; onEnd?: () => void }
): void {
  const enabled = options?.enabled ?? true;
  if (!enabled) {
    options?.onEnd?.();
    return;
  }

  // Always cancel queued utterances so rapid tapping stays super snappy
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ja-JP';
      utterance.rate = options?.rate ?? 0.88;
      utterance.pitch = 1.02;

      const jaVoice = loadJaVoice();
      if (jaVoice) {
        utterance.voice = jaVoice;
      }

      if (options?.onEnd) {
        utterance.onend = () => options.onEnd?.();
        utterance.onerror = () => options.onEnd?.();
      }

      window.speechSynthesis.speak(utterance);
      return;
    } catch {
      // Fall through to subtle chime fallback
    }
  }

  // Subtle audible fallback if Web Speech API is unavailable
  playTapSound(enabled);
  options?.onEnd?.();
}

export function hasJapaneseVoice(): boolean {
  return !!loadJaVoice();
}
