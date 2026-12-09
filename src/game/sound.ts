type BattleVoiceKind = 'domain-expansion' | 'victory' | 'defeat';

const VOICE_STORAGE_PREFIX = 'jejc_voice_v3_';

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private voiceDataUrls = new Map<BattleVoiceKind, string>();
  private voiceBuffers = new Map<BattleVoiceKind, AudioBuffer>();
  private voicePromises = new Map<BattleVoiceKind, Promise<void>>();
  private apiCooldownUntil = 0;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis cleanup errors
      }
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  async preloadDomainVoice(): Promise<void> {
    if (Date.now() < this.apiCooldownUntil) return;
    await Promise.all([
      this.preloadVoice('domain-expansion'),
      this.preloadVoice('victory'),
      this.preloadVoice('defeat'),
    ]);
  }

  private loadStoredVoice(kind: BattleVoiceKind): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.sessionStorage.getItem(`${VOICE_STORAGE_PREFIX}${kind}`);
    } catch {
      return null;
    }
  }

  private saveStoredVoice(kind: BattleVoiceKind, dataUrl: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(`${VOICE_STORAGE_PREFIX}${kind}`, dataUrl);
    } catch {
      // ignore storage quota errors
    }
  }

  async preloadVoice(kind: BattleVoiceKind): Promise<void> {
    if (typeof window === 'undefined') return;
    if (this.voiceDataUrls.has(kind)) {
      await this.decodeVoiceBufferIfNeeded(kind);
      return;
    }
    const stored = this.loadStoredVoice(kind);
    if (stored) {
      this.voiceDataUrls.set(kind, stored);
      await this.decodeVoiceBufferIfNeeded(kind);
      return;
    }
    if (Date.now() < this.apiCooldownUntil) {
      return;
    }
    const existing = this.voicePromises.get(kind);
    if (existing) {
      return existing;
    }

    const promise = (async () => {
      try {
        const res = await fetch(`/api/voice/${kind}`);
        if (!res.ok) {
          const errPayload = (await res.json().catch(() => ({}))) as {
            error?: string;
            retryAfterSec?: number;
          };
          const cooldownSec =
            typeof errPayload.retryAfterSec === 'number' && errPayload.retryAfterSec > 0
              ? errPayload.retryAfterSec
              : res.status === 429
              ? 300
              : 60;
          this.apiCooldownUntil = Math.max(
            this.apiCooldownUntil,
            Date.now() + cooldownSec * 1000
          );
          return;
        }
        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
        };
        if (data.audioBase64) {
          const mime = data.mimeType || 'audio/wav';
          const dataUrl = `data:${mime};base64,${data.audioBase64}`;
          this.voiceDataUrls.set(kind, dataUrl);
          this.saveStoredVoice(kind, dataUrl);
          await this.decodeVoiceBufferIfNeeded(kind);
        }
      } catch {
        this.apiCooldownUntil = Math.max(
          this.apiCooldownUntil,
          Date.now() + 60_000
        );
      }
    })();

    this.voicePromises.set(kind, promise);
    try {
      await promise;
    } finally {
      this.voicePromises.delete(kind);
    }
  }

  private async decodeVoiceBufferIfNeeded(kind: BattleVoiceKind): Promise<void> {
    const dataUrl = this.voiceDataUrls.get(kind);
    if (!dataUrl || this.voiceBuffers.has(kind)) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    try {
      const base64 = dataUrl.split(',')[1];
      if (!base64) return;
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
      this.voiceBuffers.set(kind, decoded);
    } catch {
      // Fallback to HTMLAudioElement if decodeAudioData fails
    }
  }

  private playMasteredBuffer(
    buf: AudioBuffer,
    ctx: AudioContext,
    delaySec: number
  ) {
    const startAt = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    // Broadcast compressor prevents clipping on intense screams
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-16, startAt);
    comp.knee.setValueAtTime(12, startAt);
    comp.ratio.setValueAtTime(4, startAt);
    comp.attack.setValueAtTime(0.003, startAt);
    comp.release.setValueAtTime(0.18, startAt);

    // Dry voice path
    const dryGain = ctx.createGain();
    dryGain.gain.setValueAtTime(0.95, startAt);

    // Subtle arena hall echo tail
    const delay = ctx.createDelay(0.5);
    delay.delayTime.setValueAtTime(0.115, startAt);

    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.setValueAtTime(2200, startAt);

    const echoGain = ctx.createGain();
    echoGain.gain.setValueAtTime(0.2, startAt);

    const echoFeedback = ctx.createGain();
    echoFeedback.gain.setValueAtTime(0.24, startAt);

    src.connect(dryGain);
    dryGain.connect(comp);

    src.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(echoGain);
    echoGain.connect(comp);
    echoFilter.connect(echoFeedback);
    echoFeedback.connect(delay);

    comp.connect(ctx.destination);
    src.start(startAt);
  }

  private playVoiceClip(
    kind: BattleVoiceKind,
    fallbackText: string,
    delaySec = 0.05
  ) {
    if (this.muted) return;
    const ctx = this.getCtx();
    const buf = this.voiceBuffers.get(kind);
    if (buf && ctx) {
      try {
        this.playMasteredBuffer(buf, ctx, delaySec);
        return;
      } catch {
        // Fall through to Audio element
      }
    }

    const dataUrl = this.voiceDataUrls.get(kind) ?? this.loadStoredVoice(kind);
    if (dataUrl) {
      if (!this.voiceDataUrls.has(kind)) {
        this.voiceDataUrls.set(kind, dataUrl);
      }
      if (ctx) {
        void this.decodeVoiceBufferIfNeeded(kind);
      }
      try {
        const audio = new Audio(dataUrl);
        audio.volume = 0.95;
        setTimeout(() => {
          void audio.play().catch(() => {});
        }, Math.round(delaySec * 1000));
        return;
      } catch {
        // Fall through to SpeechSynthesis
      }
    }

    if (Date.now() >= this.apiCooldownUntil) {
      void this.preloadVoice(kind);
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(fallbackText);
        if (kind === 'domain-expansion') {
          utter.rate = 0.9;
          utter.pitch = 0.85;
        } else if (kind === 'victory') {
          utter.rate = 1.02;
          utter.pitch = 1.08;
        } else {
          utter.rate = 0.82;
          utter.pitch = 0.72;
        }
        utter.volume = 1.0;
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          const preferred =
            voices.find(
              (v) =>
                v.lang.startsWith('en') &&
                /daniel|david|alex|george|male|google us|google uk/i.test(v.name)
            ) || voices.find((v) => v.lang.startsWith('en'));
          if (preferred) utter.voice = preferred;
        }
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore if browser blocks speechSynthesis
      }
    }
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playRoundStart() {
    void this.preloadDomainVoice();
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Medieval horn triad
    [220, 277.18, 329.63].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  playHit(intensity = 1) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 135 + Math.min(1.5, intensity) * 65;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.1);
    gain.gain.setValueAtTime(0.14 * Math.min(1.4, intensity), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playSwing(heavy = false) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 180 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 70 : 120, now + 0.1);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playClash() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Dual metallic ring overtones
    [880, 1320].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + 0.12);
      gain.gain.setValueAtTime(idx === 0 ? 0.065 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    });
  }

  playShoot(pitch = 520, style: 'zap' | 'flame' | 'rail' | 'thump' | 'whirr' = 'zap') {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (style === 'rail') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1240, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    } else if (style === 'flame') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(95, now + 0.07);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    } else if (style === 'thump') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.11);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else if (style === 'whirr') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.1);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.35, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playAbility(kind: 'standard' | 'freeze' | 'void' | 'shield' | 'thunder' = 'standard') {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'freeze') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(1560, now + 0.18);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    } else if (kind === 'void') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.35);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    } else if (kind === 'shield') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(660, now + 0.07);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    } else if (kind === 'thunder') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(840, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.16);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.15);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.37);
  }

  playBumper() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.07);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playSurgePad() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  playHeal() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.12);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playDomainShift() {
    this.playDomainExpansion();
  }

  playDomainExpansion() {
    if (this.muted) return;

    // 1. Deep resonant domain surge + harmonic swell via Web Audio
    const ctx = this.getCtx();
    if (ctx) {
      const now = ctx.currentTime;

      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(105, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.85);
      subGain.gain.setValueAtTime(0.22, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      sub.connect(subGain);
      subGain.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.92);

      [146.83, 220, 293.66, 440].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        const t = now + i * 0.04;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.065 : 0.035, t + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 1.05);
      });
    }

    // 2. Play refined screaming "Domain... Expansion!" voice clip
    this.playVoiceClip('domain-expansion', 'Domain... Expansion!', 0.04);
  }

  playPowerUp() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  playExplosion() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.25);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playKO() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  playVictory() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Ascending medieval brass fanfare (G4 -> B4 -> D5 -> G5)
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'sawtooth' : 'triangle';
      const t = now + idx * 0.11;
      const dur = idx === notes.length - 1 ? 0.65 : 0.2;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(idx === notes.length - 1 ? 0.1 : 0.12, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });

    // Warm triumph chord shimmer under the final note
    [392.0, 493.88, 587.33].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + 0.33;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.75);
    });

    this.playVoiceClip('victory', 'Victory!', 0.2);
  }

  playDefeat() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Heavy low impact toll
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.65);
    subGain.gain.setValueAtTime(0.16, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.72);

    // Somber descending minor horn progression (E4 -> D4 -> C4 -> A3)
    const notes = [329.63, 293.66, 261.63, 220.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.14;
      const dur = idx === notes.length - 1 ? 0.68 : 0.24;
      osc.frequency.setValueAtTime(freq, t);
      if (idx === notes.length - 1) {
        osc.frequency.linearRampToValueAtTime(freq * 0.96, t + dur);
      }
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });

    this.playVoiceClip('defeat', 'Defeat!', 0.16);
  }
}

export const sound = new SoundManager();
