/**
 * Calm-Dream Piano + Place-Specific Soundscape for "Soldier's Return"
 *
 * Chapters I–V (The Dream): Gentle, peaceful, nostalgic solo piano chords
 * over soft daytime life (station steam/chime, gentle road rain, quiet hall,
 * autumn park breeze & birds, warm café clinks). Brief unsettling glitches
 * ONLY on the cigarette blood-taste, forest crows, and torn newspaper.
 *
 * Chapter VI (The Bus -> The House): The calm piano slows, detunes slightly,
 * and fades into a hollow diesel bus hum -> rising tinnitus & heartbeat.
 *
 * Chapter VII (The Forest): Music is gone. Cold pine wind + circling crows
 * -> sharp gunshot -> dead silence.
 */

export class Soundscape {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.currentScene = 1;
    this.noiseBuffer = null;
    this.whiteBuffer = null;

    this.bedGain = null;
    this.bedFilter = null;
    this.airGain = null;
    this.airFilter = null;
    this.tinnitusOsc = null;
    this.tinnitusGain = null;

    this.timers = [];
    this.pianoStep = 0;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.ctx.destination);

    const sr = this.ctx.sampleRate;
    const len = sr * 4;

    // Warm brown noise (soft ambience, distant train, breeze, bus hum)
    this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
    const brown = this.noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      brown[i] = (last + 0.03 * w) / 1.03;
      last = brown[i];
      brown[i] *= 2.8;
    }

    // Crisp white noise (steam, rain, paper tear, gunshot)
    this.whiteBuffer = this.ctx.createBuffer(1, len, sr);
    const white = this.whiteBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      white[i] = Math.random() * 2 - 1;
    }

    // Ambient low-mid bed
    const bedSrc = this.ctx.createBufferSource();
    bedSrc.buffer = this.noiseBuffer;
    bedSrc.loop = true;
    this.bedFilter = this.ctx.createBiquadFilter();
    this.bedFilter.type = 'lowpass';
    this.bedFilter.frequency.value = 460;
    this.bedGain = this.ctx.createGain();
    this.bedGain.gain.value = 0.001;
    bedSrc.connect(this.bedFilter);
    this.bedFilter.connect(this.bedGain);
    this.bedGain.connect(this.master);
    bedSrc.start();

    // High-mid air bed (gentle rain / breeze / wind)
    const airSrc = this.ctx.createBufferSource();
    airSrc.buffer = this.whiteBuffer;
    airSrc.loop = true;
    this.airFilter = this.ctx.createBiquadFilter();
    this.airFilter.type = 'bandpass';
    this.airFilter.frequency.value = 1800;
    this.airFilter.Q.value = 0.9;
    this.airGain = this.ctx.createGain();
    this.airGain.gain.value = 0.0001;
    airSrc.connect(this.airFilter);
    this.airFilter.connect(this.airGain);
    this.airGain.connect(this.master);
    airSrc.start();

    // High tinnitus ring (silent until Chapter 6)
    this.tinnitusOsc = this.ctx.createOscillator();
    this.tinnitusOsc.type = 'sine';
    this.tinnitusOsc.frequency.value = 3900;
    this.tinnitusGain = this.ctx.createGain();
    this.tinnitusGain.gain.value = 0.0001;
    this.tinnitusOsc.connect(this.tinnitusGain);
    this.tinnitusGain.connect(this.master);
    this.tinnitusOsc.start();
  }

  clearTimers() {
    this.timers.forEach((id) => clearInterval(id));
    this.timers = [];
  }

  addLoop(fn, ms, immediate = false) {
    if (immediate) fn();
    const id = window.setInterval(() => {
      if (this.enabled) fn();
    }, ms);
    this.timers.push(id);
  }

  async enable() {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.enabled = true;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.85, now, 0.35);
    this.setScene(this.currentScene || 1);
  }

  disable() {
    this.enabled = false;
    this.clearTimers();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.0001, now, 0.25);
  }

  /* ---------- Warm, Calm Dream Piano Synthesizer ---------- */
  playPianoNote(freq, volume = 0.065, duration = 2.8) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    // Soft felt-piano timbre (fundamental + gentle 2nd harmonic)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.value = freq;
    osc2.frequency.value = freq * 2;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(360, now + duration);

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.16;

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  startDreamPiano(detuned = false, tempoMs = 1550, volume = 0.06) {
    // Gentle, nostalgic Cmaj7 -> Am9 -> Fmaj7 -> G6 melody (peaceful dream of home)
    const notes = [
      261.63, 329.63, 392.0, 493.88, // C4 E4 G4 B4
      220.0,  329.63, 392.0, 440.0,  // A3 E4 G4 A4
      174.61, 261.63, 329.63, 392.0, // F3 C4 E4 G4
      196.0,  293.66, 329.63, 392.0, // G3 D4 E4 G4
    ];

    this.addLoop(() => {
      const base = notes[this.pianoStep % notes.length];
      this.pianoStep += 1;
      // In Chapter 6 (on the bus), slightly detune & slow down so the dream begins to crack
      const freq = detuned ? base * (0.985 - Math.random() * 0.012) : base;
      this.playPianoNote(freq, volume, detuned ? 3.4 : 2.6);
    }, tempoMs, true);
  }

  setScene(sceneNum) {
    this.currentScene = sceneNum;
    if (!this.ctx || !this.enabled) return;

    const now = this.ctx.currentTime;
    this.clearTimers();
    this.tinnitusGain.gain.setTargetAtTime(0.0001, now, 0.4);

    const profiles = {
      // 1. Calm Morning Station: gentle hall warmth + soft steam + peaceful piano
      1: { bedFreq: 560, bed: 0.2, airFreq: 2000, air: 0.025 },
      // 2. Calm Taxi Ride: soft cabin purr + light breeze + peaceful piano
      2: { bedFreq: 320, bed: 0.22, airFreq: 2300, air: 0.038 },
      // 3. Quiet Headquarters: hushed air, slow sparse piano
      3: { bedFreq: 210, bed: 0.04, airFreq: 1100, air: 0.008 },
      // 4. Sunny Autumn Park: soft breeze + distant birds + gentle piano
      4: { bedFreq: 480, bed: 0.13, airFreq: 1500, air: 0.03 },
      // 5. Warm Café: cozy quiet + soft cup clinks + gentle piano
      5: { bedFreq: 400, bed: 0.15, airFreq: 1700, air: 0.015 },
      // 6. Evening Bus -> House: deep bus hum, piano slows & detunes
      6: { bedFreq: 210, bed: 0.3, airFreq: 1100, air: 0.02 },
      // 7. The Forest: NO MUSIC — cold rushing pine wind & circling crows
      7: { bedFreq: 860, bed: 0.34, airFreq: 1650, air: 0.095 },
    };

    const p = profiles[sceneNum] || profiles[1];
    this.bedFilter.frequency.setTargetAtTime(p.bedFreq, now, 0.8);
    this.bedGain.gain.setTargetAtTime(p.bed, now, 0.8);
    this.airFilter.frequency.setTargetAtTime(p.airFreq, now, 0.8);
    this.airGain.gain.setTargetAtTime(p.air, now, 0.8);

    if (sceneNum === 1) {
      this.startDreamPiano(false, 1500, 0.065);
      this.playSteamHiss(0.09);
      this.addLoop(() => this.playStationChime(), 11000, false);
    } else if (sceneNum === 2) {
      this.startDreamPiano(false, 1650, 0.055);
    } else if (sceneNum === 3) {
      this.startDreamPiano(false, 2400, 0.038);
    } else if (sceneNum === 4) {
      this.startDreamPiano(false, 1500, 0.06);
      this.addLoop(() => this.playDistantBird(), 3600, true);
    } else if (sceneNum === 5) {
      this.startDreamPiano(false, 1600, 0.055);
      this.addLoop(() => this.playCafeClink(), 4800, true);
    } else if (sceneNum === 6) {
      // The dream begins to crack on the evening bus
      this.startDreamPiano(true, 2600, 0.042);
    } else if (sceneNum === 7) {
      this.startCrows(1500, 0.19);
    }
  }

  /* ---------- Gentle Place Foley & Glitch Effects ---------- */
  playSteamHiss(vol = 0.09) {
    if (!this.ctx || !this.enabled || !this.whiteBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2800, now);
    filter.frequency.exponentialRampToValueAtTime(1200, now + 1.4);
    filter.Q.value = 1.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 1.6);
  }

  playStationChime() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + i * 0.34;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.026, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 1.1);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 1.15);
    });
  }

  playDistantBird() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 2400 + Math.random() * 800;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.19);
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.015, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.22);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playCafeClink() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2950 + Math.random() * 500, now);
    gain.gain.setValueAtTime(0.022, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  triggerBloodPulse() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    // Brief eerie glitch thump inside the calm dream
    [0, 0.28].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.18);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.32, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.25);
    });
  }

  startCrows(intervalMs = 2000, volume = 0.14) {
    this.addLoop(() => this.playCrowCaw(volume * (0.7 + Math.random() * 0.5)), intervalMs, true);
  }

  playCrowCaw(volume = 0.14) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    const base = 540 + Math.random() * 140;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.66, now + 0.28);

    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  playChessClack() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    [0, 0.45].forEach((offset) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now + offset);
      osc.frequency.exponentialRampToValueAtTime(145, now + offset + 0.045);
      gain.gain.setValueAtTime(0.2, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.07);
    });
  }

  playPaperTear() {
    if (!this.ctx || !this.enabled || !this.whiteBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(950, now + 0.38);
    filter.Q.value = 1.4;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.42, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.45);
  }

  triggerTinnitus() {
    if (!this.ctx || !this.enabled) return;
    this.clearTimers(); // Dream piano stops completely at the doorway
    const now = this.ctx.currentTime;
    this.tinnitusGain.gain.cancelScheduledValues(now);
    this.tinnitusGain.gain.setTargetAtTime(0.024, now, 1.4);
    this.bedGain.gain.setTargetAtTime(0.05, now, 1.0);
    this.triggerBloodPulse();
  }

  playGunshotAndSilence() {
    this.clearTimers();
    if (!this.ctx || !this.enabled || !this.whiteBuffer) return;
    const now = this.ctx.currentTime;

    this.tinnitusGain.gain.setTargetAtTime(0.0001, now + 0.05, 0.04);
    this.bedGain.gain.setTargetAtTime(0.0001, now + 0.05, 0.04);
    this.airGain.gain.setTargetAtTime(0.0001, now + 0.05, 0.04);

    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3600, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.6);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.95, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.75);

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.3);
    subGain.gain.setValueAtTime(0.75, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    sub.connect(subGain);
    subGain.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.38);
  }
}
