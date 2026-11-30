class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private anthemGain: GainNode | null = null;
  private anthemTimers: number[] = [];
  private anthemListeners: Set<(playing: boolean) => void> = new Set();
  private anthemPlaying = false;

  public isMuted() {
    return this.muted;
  }

  public isAnthemPlaying() {
    return this.anthemPlaying;
  }

  public subscribeAnthem(listener: (playing: boolean) => void): () => void {
    this.anthemListeners.add(listener);
    listener(this.anthemPlaying);
    return () => {
      this.anthemListeners.delete(listener);
    };
  }

  private setAnthemPlaying(val: boolean) {
    this.anthemPlaying = val;
    this.anthemListeners.forEach((fn) => fn(val));
  }

  public setMuted(val: boolean) {
    this.muted = val;
    if (val) {
      this.stopChampionAnthem();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    startTimeOffset: number,
    duration: number,
    type: OscillatorType = "triangle",
    gainPeak = 0.14,
    destination?: AudioNode
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + startTimeOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(destination ?? ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playWarmBrass(
    freq: number,
    startTimeOffset: number,
    duration: number,
    gainPeak: number,
    destination: AudioNode
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + startTimeOffset;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = "sawtooth";
    osc2.type = "triangle";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.003, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.025);
    gain.gain.setValueAtTime(gainPeak * 0.85, now + Math.max(0.03, duration * 0.65));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);
  }

  private playKick(startTimeOffset: number, destination: AudioNode) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + startTimeOffset;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.12);

    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  private playNoiseHit(
    startTimeOffset: number,
    duration: number,
    highpassFreq: number,
    gainPeak: number,
    destination: AudioNode
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + startTimeOffset;

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(highpassFreq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  public playPop() {
    this.playTone(540, 0, 0.08, "sine", 0.08);
    this.playTone(720, 0.03, 0.07, "sine", 0.06);
  }

  public playStartRec() {
    this.playTone(523.25, 0, 0.12, "triangle", 0.12);
    this.playTone(659.25, 0.1, 0.14, "triangle", 0.12);
    this.playTone(783.99, 0.2, 0.18, "sine", 0.14);
  }

  public playStopRec() {
    this.playTone(659.25, 0, 0.12, "triangle", 0.1);
    this.playTone(523.25, 0.11, 0.18, "sine", 0.11);
  }

  public playLampTick(index: number) {
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33];
    const f = scale[index % scale.length];
    this.playTone(f, 0, 0.16, "triangle", 0.12);
  }

  public playAppreciationMelody(metCount: number) {
    if (this.muted) return;

    if (metCount <= 0) {
      this.playTone(392.0, 0.0, 0.22, "sine", 0.11);
      this.playTone(440.0, 0.18, 0.22, "sine", 0.11);
      this.playTone(523.25, 0.36, 0.35, "triangle", 0.12);
      return;
    }

    if (metCount === 1) {
      const notes = [
        [523.25, 0.0, 0.18],
        [659.25, 0.14, 0.18],
        [783.99, 0.28, 0.22],
        [1046.5, 0.44, 0.38],
      ];
      notes.forEach(([f, t, d]) => this.playTone(f, t, d, "triangle", 0.14));
      return;
    }

    if (metCount === 2) {
      const notes = [
        [523.25, 0.0, 0.14],
        [587.33, 0.12, 0.14],
        [659.25, 0.24, 0.16],
        [783.99, 0.38, 0.18],
        [659.25, 0.52, 0.14],
        [1046.5, 0.66, 0.42],
      ];
      notes.forEach(([f, t, d]) => this.playTone(f, t, d, "triangle", 0.14));
      return;
    }

    if (metCount === 3) {
      const notes: [number, number, number, OscillatorType][] = [
        [523.25, 0.0, 0.16, "triangle"],
        [659.25, 0.13, 0.16, "triangle"],
        [783.99, 0.26, 0.16, "triangle"],
        [1046.5, 0.4, 0.4, "triangle"],
        [523.25, 0.4, 0.4, "sine"],
        [783.99, 0.4, 0.4, "sine"],
        [1318.51, 0.62, 0.35, "sine"],
      ];
      notes.forEach(([f, t, d, type]) => this.playTone(f, t, d, type, 0.12));
      return;
    }

    if (metCount === 4) {
      const notes: [number, number, number, OscillatorType][] = [
        [587.33, 0.0, 0.14, "triangle"],
        [739.99, 0.11, 0.14, "triangle"],
        [880.0, 0.22, 0.14, "triangle"],
        [1174.66, 0.34, 0.22, "triangle"],
        [880.0, 0.52, 0.14, "sine"],
        [1174.66, 0.64, 0.45, "triangle"],
        [1479.98, 0.68, 0.42, "sine"],
      ];
      notes.forEach(([f, t, d, type]) => this.playTone(f, t, d, type, 0.12));
      return;
    }

    const grand: [number, number, number, OscillatorType][] = [
      [523.25, 0.0, 0.14, "triangle"],
      [659.25, 0.11, 0.14, "triangle"],
      [783.99, 0.22, 0.14, "triangle"],
      [1046.5, 0.34, 0.2, "triangle"],
      [783.99, 0.5, 0.14, "triangle"],
      [1046.5, 0.64, 0.52, "triangle"],
      [1318.51, 0.64, 0.52, "sine"],
      [1567.98, 0.72, 0.5, "sine"],
      [2093.0, 0.84, 0.42, "sine"],
    ];
    grand.forEach(([f, t, d, type]) => this.playTone(f, t, d, type, 0.11));
  }

  public stopChampionAnthem() {
    this.anthemTimers.forEach((id) => window.clearTimeout(id));
    this.anthemTimers = [];
    if (this.anthemGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.anthemGain.gain.cancelScheduledValues(now);
        this.anthemGain.gain.setValueAtTime(this.anthemGain.gain.value, now);
        this.anthemGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        const oldGain = this.anthemGain;
        window.setTimeout(() => {
          try {
            oldGain.disconnect();
          } catch {
            // ignore
          }
        }, 120);
      } catch {
        // ignore
      }
      this.anthemGain = null;
    }
    this.setAnthemPlaying(false);
  }

  /**
   * Lagu Kemenangan Juara (~11 detik, meriah, heboh & ceria ala juara piala!)
   * Terdiri dari: Intro Drumroll + Fanfare Terompet -> Bait Juara Ceria -> Klimaks Puncak + Simbal Kemenangan
   */
  public playChampionAnthem() {
    if (this.muted) return;
    this.stopChampionAnthem();

    const ctx = this.ensureContext();
    if (!ctx) return;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.95, ctx.currentTime);
    bus.connect(ctx.destination);
    this.anthemGain = bus;
    this.setAnthemPlaying(true);

    // Tempo 132 BPM -> 1 ketuk (quarter) = 0.4545 detik, 1/8 = 0.227s, 1/16 = 0.1136s
    const Q = 0.45;
    const E = Q / 2;
    const S = Q / 4;

    // Frekuensi nada (C Major ceria & cerah)
    const N = {
      C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
      C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98,
    };

    // --- 1. INTRO: DRUMROLL + FANFARE PEMBUKA (0 - 4 ketuk) ---
    for (let i = 0; i < 8; i++) {
      this.playNoiseHit(i * S, 0.08, 1800, 0.06 + i * 0.012, bus);
    }
    this.playKick(0, bus);
    this.playKick(2 * Q, bus);
    this.playNoiseHit(2 * Q, 0.55, 3200, 0.16, bus); // Simbal pembuka

    const introBrass: [number, number, number][] = [
      [N.G4, 0, E],
      [N.C5, E, E],
      [N.E5, 2 * E, E],
      [N.G5, 3 * E, 1.5 * E],
      [N.E5, 4.5 * E, 0.5 * E],
      [N.G5, 2.5 * Q, 1.4 * Q],
    ];
    introBrass.forEach(([f, t, d]) => this.playWarmBrass(f, t, d, 0.11, bus));
    this.playTone(N.C3, 0, Q * 2, "triangle", 0.18, bus);
    this.playTone(N.G3, 2 * Q, Q * 1.8, "triangle", 0.18, bus);

    // --- 2. BAGIAN UTAMA: MELODI JUARA STADION CERIA (ketuk 4 s.d. 20) ---
    const mainStart = 4 * Q;

    // Beat Drum Enerjik 16 ketuk (Kick-Hihat-Snare-Hihat)
    for (let b = 0; b < 16; b++) {
      const bt = mainStart + b * Q;
      if (b % 2 === 0) {
        this.playKick(bt, bus);
      } else {
        this.playNoiseHit(bt, 0.12, 1600, 0.12, bus); // Snare
      }
      // Hi-hat ceria di off-beat
      this.playNoiseHit(bt + E, 0.05, 5500, 0.05, bus);
      if (b === 7 || b === 15) {
        // Fill drum meriah tiap akhir 8 ketuk
        this.playNoiseHit(bt + E, 0.08, 2200, 0.11, bus);
        this.playNoiseHit(bt + E + S, 0.08, 2200, 0.13, bus);
      }
    }

    // Bassline melompat (C - G - Am - F - C - G - C)
    const bassProg: [number, number][] = [
      [N.C3, 0], [N.G3, 1], [N.C3, 2], [N.G3, 3],
      [N.A3, 4], [N.E3, 5], [N.F3, 6], [N.C3, 7],
      [N.C3, 8], [N.G3, 9], [N.A3, 10], [N.F3, 11],
      [N.G3, 12], [N.G3, 13], [N.C3, 14], [N.G3, 15],
    ];
    bassProg.forEach(([f, b]) => {
      this.playTone(f, mainStart + b * Q, Q * 0.78, "triangle", 0.19, bus);
    });

    // Melodi Brass + Glockenspiel Utama (heboh & gampang diingat anak SD!)
    const melody: [number, number, number][] = [
      // Bar 1 (C): Ta-da-da-daa!
      [N.C5, 0, E], [N.E5, E, E], [N.G5, 2 * E, Q], [N.A5, 4 * E, E], [N.G5, 5 * E, E], [N.E5, 6 * E, Q],
      // Bar 2 (Am - F): Naik penuh semangat!
      [N.A5, 8 * E, E], [N.G5, 9 * E, E], [N.E5, 10 * E, E], [N.C5, 11 * E, E], [N.F5, 12 * E, E], [N.G5, 13 * E, E], [N.A5, 14 * E, Q],
      // Bar 3 (C - Am - F): Puncak ceria!
      [N.G5, 16 * E, E], [N.A5, 17 * E, E], [N.C6, 18 * E, Q], [N.B5, 20 * E, E], [N.A5, 21 * E, E], [N.G5, 22 * E, E], [N.F5, 23 * E, E],
      // Bar 4 (G - C): Menuju kemenangan!
      [N.E5, 24 * E, E], [N.G5, 25 * E, E], [N.D5, 26 * E, E], [N.G5, 27 * E, E], [N.C6, 28 * E, 1.8 * Q],
    ];
    melody.forEach(([f, offset, dur]) => {
      const t = mainStart + offset;
      this.playWarmBrass(f, t, dur, 0.105, bus);
      this.playTone(f * 2, t, dur * 0.85, "sine", 0.045, bus); // Lapisan glockenspiel berkilau
    });

    // Harmoni akor pengisi di setiap 2 ketuk
    const chords: [number[], number][] = [
      [[N.E4, N.G4], 0],
      [[N.E4, N.G4], 2],
      [[N.E4, N.A4], 4],
      [[N.F4, N.A4], 6],
      [[N.E4, N.G4], 8],
      [[N.F4, N.A4], 10],
      [[N.D4, N.G4, N.B4], 12],
      [[N.E4, N.G4, N.C5], 14],
    ];
    chords.forEach(([notes, b]) => {
      notes.forEach((f) => this.playTone(f, mainStart + b * Q, Q * 1.4, "triangle", 0.055, bus));
    });

    // --- 3. KLIMAKS GRAND CHAMPION FINALE (ketuk 20 s.d. 26) ---
    const finaleStart = 20 * Q;

    // Arpeggio bintang naik super cepat menuju nada tertinggi!
    const sparkleRun = [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6, N.D6, N.E6, N.G6];
    sparkleRun.forEach((f, idx) => {
      this.playTone(f, finaleStart + idx * (S * 0.85), 0.35, "sine", 0.08, bus);
    });

    // Hentakan drum penutup ("DUM - DUM - DUUUM!")
    this.playKick(finaleStart, bus);
    this.playKick(finaleStart + Q, bus);
    this.playNoiseHit(finaleStart + Q, 0.15, 1600, 0.16, bus);
    this.playKick(finaleStart + 2 * Q, bus);
    this.playNoiseHit(finaleStart + 2 * Q, 1.3, 2800, 0.2, bus); // Simbal grand finale!

    // Akor Terompet Juara Terakhir (C Major 9th penuh gemuruh)
    const finaleHits: [number, number, number][] = [
      [N.G5, finaleStart, E],
      [N.A5, finaleStart + E, E],
      [N.B5, finaleStart + Q, E],
      [N.G5, finaleStart + Q + E, E],
    ];
    finaleHits.forEach(([f, t, d]) => this.playWarmBrass(f, t, d, 0.12, bus));

    const grandChord = [N.C4, N.E4, N.G4, N.C5, N.E5, N.G5, N.C6];
    grandChord.forEach((f) => {
      this.playWarmBrass(f, finaleStart + 2 * Q, 1.85, 0.065, bus);
    });
    this.playTone(N.C3, finaleStart + 2 * Q, 1.9, "triangle", 0.22, bus);
    this.playTone(N.D6, finaleStart + 2 * Q + 0.15, 1.5, "sine", 0.05, bus);
    this.playTone(N.E6, finaleStart + 2 * Q + 0.3, 1.3, "sine", 0.05, bus);

    const totalMs = Math.ceil((finaleStart + 2 * Q + 2.0) * 1000);
    const doneTimer = window.setTimeout(() => {
      this.setAnthemPlaying(false);
    }, totalMs);
    this.anthemTimers.push(doneTimer);
  }

  public speakIndonesian(text: string) {
    if (this.muted || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "id-ID";
      utter.rate = 0.96;
      utter.pitch = 1.12;
      const voices = window.speechSynthesis.getVoices();
      const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith("id"));
      if (idVoice) {
        utter.voice = idVoice;
      }
      window.speechSynthesis.speak(utter);
    } catch {
      // Abaikan bila speechSynthesis dibatasi browser
    }
  }
}

export const soundEngine = new SoundEngine();
