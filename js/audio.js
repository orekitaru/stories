/**
 * Procedural Web Audio Soundscape Engine for "Soldier's Return"
 * Zero external audio files required — synthesizes warm, moody, non-cheesy
 * ambient layers (station steam/rumble, rain, hollow HQ room tone, crows,
 * wooden chess clack, paper tear, rising tinnitus, and final gunshot).
 */

export class Soundscape {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.currentScene = 0;
    this.noiseBuffer = null;
    this.bedGain = null;
    this.bedFilter = null;
    this.droneOsc = null;
    this.droneGain = null;
    this.tinnitusOsc = null;
    this.tinnitusGain = null;
    this.crowTimer = null;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.ctx.destination);

    // Build a 4-second brown/pink-ish noise buffer for organic ambient beds
    const sr = this.ctx.sampleRate;
    const length = sr * 4;
    this.noiseBuffer = this.ctx.createBuffer(1, length, sr);
    const data = this.noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.028 * white) / 1.028;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    // Continuous ambient noise bed (filtered per scene)
    const bedSource = this.ctx.createBufferSource();
    bedSource.buffer = this.noiseBuffer;
    bedSource.loop = true;

    this.bedFilter = this.ctx.createBiquadFilter();
    this.bedFilter.type = 'lowpass';
    this.bedFilter.frequency.value = 340;

    this.bedGain = this.ctx.createGain();
    this.bedGain.gain.value = 0.001;

    bedSource.connect(this.bedFilter);
    this.bedFilter.connect(this.bedGain);
    this.bedGain.connect(this.master);
    bedSource.start();

    // Subtle low atmospheric drone
    this.droneOsc = this.ctx.createOscillator();
    this.droneOsc.type = 'sine';
    this.droneOsc.frequency.value = 62;
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.001;
    this.droneOsc.connect(this.droneGain);
    this.droneGain.connect(this.master);
    this.droneOsc.start();

    // High tinnitus oscillator (silent until Scene 6 dread)
    this.tinnitusOsc = this.ctx.createOscillator();
    this.tinnitusOsc.type = 'sine';
    this.tinnitusOsc.frequency.value = 3850;
    this.tinnitusGain = this.ctx.createGain();
    this.tinnitusGain.gain.value = 0.0001;
    this.tinnitusOsc.connect(this.tinnitusGain);
    this.tinnitusGain.connect(this.master);
    this.tinnitusOsc.start();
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
    this.master.gain.setTargetAtTime(0.75, now, 0.45);
    this.setScene(this.currentScene || 1);
  }

  disable() {
    this.enabled = false;
    this.stopCrows();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.0001, now, 0.25);
  }

  setScene(sceneNum) {
    this.currentScene = sceneNum;
    if (!this.ctx || !this.enabled) return;

    const now = this.ctx.currentTime;
    this.stopCrows();
    this.tinnitusGain.gain.setTargetAtTime(0.0001, now, 0.4);

    // Tune ambient bed & drone per chapter mood
    const profiles = {
      1: { freq: 420, bed: 0.28, droneFreq: 58, drone: 0.05 },  // Sochi Station rumble
      2: { freq: 520, bed: 0.24, droneFreq: 68, drone: 0.04 },  // Taxi & rain
      3: { freq: 180, bed: 0.04, droneFreq: 52, drone: 0.035 }, // HQ eerie silence
      4: { freq: 620, bed: 0.14, droneFreq: 74, drone: 0.02 },  // Park breeze
      5: { freq: 380, bed: 0.16, droneFreq: 65, drone: 0.025 }, // Quiet café
      6: { freq: 240, bed: 0.22, droneFreq: 55, drone: 0.065 }, // Bus hum -> dread
      7: { freq: 780, bed: 0.34, droneFreq: 48, drone: 0.09 },  // Forest wind & crows
    };

    const p = profiles[sceneNum] || profiles[1];
    this.bedFilter.frequency.setTargetAtTime(p.freq, now, 0.9);
    this.bedGain.gain.setTargetAtTime(p.bed, now, 0.9);
    this.droneOsc.frequency.setTargetAtTime(p.droneFreq, now, 1.1);
    this.droneGain.gain.setTargetAtTime(p.drone, now, 0.9);

    if (sceneNum === 7) {
      this.startCrows(1800, 0.18);
    }
  }

  triggerBloodPulse() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    // Double low heartbeat thump
    [0, 0.28].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.18);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.28, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.25);
    });
  }

  startCrows(intervalMs = 2400, volume = 0.12) {
    this.stopCrows();
    if (!this.ctx || !this.enabled) return;
    this.playCrowCaw(volume);
    this.crowTimer = window.setInterval(() => {
      if (this.enabled) this.playCrowCaw(volume * (0.7 + Math.random() * 0.5));
    }, intervalMs);
  }

  stopCrows() {
    if (this.crowTimer) {
      clearInterval(this.crowTimer);
      this.crowTimer = null;
    }
  }

  playCrowCaw(volume = 0.12) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    const base = 540 + Math.random() * 140;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.68, now + 0.28);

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
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playPaperTear() {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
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
    const now = this.ctx.currentTime;
    this.tinnitusGain.gain.cancelScheduledValues(now);
    this.tinnitusGain.gain.setTargetAtTime(0.022, now, 1.6);
    this.bedGain.gain.setTargetAtTime(0.06, now, 1.2);
  }

  playGunshotAndSilence() {
    this.stopCrows();
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Immediate tinnitus & bed drop right after the crack
    this.tinnitusGain.gain.setTargetAtTime(0.0001, now + 0.05, 0.05);
    this.bedGain.gain.setTargetAtTime(0.0001, now + 0.05, 0.05);
    this.droneGain.gain.setTargetAtTime(0.0001, now + 0.05, 0.05);

    // Sharp crack (high-energy filtered noise)
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.55);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.95, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.7);

    // Sub-bass punch
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.28);
    subGain.gain.setValueAtTime(0.7, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    sub.connect(subGain);
    subGain.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.36);
  }
}
