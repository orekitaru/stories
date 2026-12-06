/**
 * Rich, Living Place-Specific Procedural Soundscape for "Soldier's Return"
 * Every chapter has its own distinct, layered acoustic environment:
 *  1. Sochi Station: rhythmic rail clatter, steam brake hiss, warm station murmur, distant chime
 *  2. Taxi Ride: muffled engine purr, rain pattering on glass, faint radio crackle, forest crows
 *  3. Headquarters: sudden drop to hollow cold wind through open gate, rare distant footsteps
 *  4. Autumn Park: gentle wind through leaves, soft distant birds, wooden chess clacks
 *  5. The Café: warm indoor hush, occasional porcelain cup clink, crisp newspaper tear
 *  6. Evening Bus & House: deep bus engine hum -> rising tinnitus & heartbeat at the doorway
 *  7. The Forest: rushing pine wind, circling crows -> sharp gunshot crack -> dead silence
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
    this.droneOsc = null;
    this.droneGain = null;
    this.tinnitusOsc = null;
    this.tinnitusGain = null;

    this.timers = [];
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

    // Warm brown/pink noise buffer (rumble, engines, wind, crowd murmur)
    this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
    const brown = this.noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      brown[i] = (last + 0.03 * w) / 1.03;
      last = brown[i];
      brown[i] *= 3.0;
    }

    // Crisp white noise buffer (steam hiss, rain, paper tear, gunshot)
    this.whiteBuffer = this.ctx.createBuffer(1, len, sr);
    const white = this.whiteBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      white[i] = Math.random() * 2 - 1;
    }

    // Layer 1: Low-mid ambient bed (rumble / crowd / engine / wind)
    const bedSrc = this.ctx.createBufferSource();
    bedSrc.buffer = this.noiseBuffer;
    bedSrc.loop = true;
    this.bedFilter = this.ctx.createBiquadFilter();
    this.bedFilter.type = 'lowpass';
    this.bedFilter.frequency.value = 480;
    this.bedGain = this.ctx.createGain();
    this.bedGain.gain.value = 0.001;
    bedSrc.connect(this.bedFilter);
    this.bedFilter.connect(this.bedGain);
    this.bedGain.connect(this.master);
    bedSrc.start();

    // Layer 2: High-mid air/texture bed (rain on glass / leaves / steam air)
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

    // Layer 3: Subtle tonal drone (engine hum / cold room resonance)
    this.droneOsc = this.ctx.createOscillator();
    this.droneOsc.type = 'sine';
    this.droneOsc.frequency.value = 60;
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.001;
    this.droneOsc.connect(this.droneGain);
    this.droneGain.connect(this.master);
    this.droneOsc.start();

    // Layer 4: High tinnitus ring (silent until Chapter 6)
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

  setScene(sceneNum) {
    this.currentScene = sceneNum;
    if (!this.ctx || !this.enabled) return;

    const now = this.ctx.currentTime;
    this.clearTimers();
    this.tinnitusGain.gain.setTargetAtTime(0.0001, now, 0.4);

    const profiles = {
      // 1. Sochi Station: lively crowd murmur + warm hall + steam air
      1: { bedFreq: 680, bed: 0.36, airFreq: 2100, air: 0.045, droneFreq: 64, drone: 0.05 },
      // 2. Taxi Ride: steady car cabin hum + rain on glass
      2: { bedFreq: 310, bed: 0.32, airFreq: 2600, air: 0.075, droneFreq: 54, drone: 0.075 },
      // 3. Headquarters: sudden eerie drop into cold cavernous silence
      3: { bedFreq: 190, bed: 0.045, airFreq: 900, air: 0.008, droneFreq: 48, drone: 0.032 },
      // 4. Autumn Park: open gentle breeze through trees
      4: { bedFreq: 520, bed: 0.16, airFreq: 1400, air: 0.04, droneFreq: 72, drone: 0.012 },
      // 5. The Café: cozy low room tone
      5: { bedFreq: 420, bed: 0.19, airFreq: 1700, air: 0.018, droneFreq: 66, drone: 0.02 },
      // 6. Evening Bus & House: deep diesel bus hum
      6: { bedFreq: 220, bed: 0.3, airFreq: 1200, air: 0.02, droneFreq: 46, drone: 0.085 },
      // 7. The Forest: cold rushing wind in pines
      7: { bedFreq: 840, bed: 0.34, airFreq: 1650, air: 0.095, droneFreq: 44, drone: 0.08 },
    };

    const p = profiles[sceneNum] || profiles[1];
    this.bedFilter.frequency.setTargetAtTime(p.bedFreq, now, 0.75);
    this.bedGain.gain.setTargetAtTime(p.bed, now, 0.75);
    this.airFilter.frequency.setTargetAtTime(p.airFreq, now, 0.75);
    this.airGain.gain.setTargetAtTime(p.air, now, 0.75);
    this.droneOsc.frequency.setTargetAtTime(p.droneFreq, now, 0.9);
    this.droneGain.gain.setTargetAtTime(p.drone, now, 0.8);

    // Living place-specific acoustic events
    if (sceneNum === 1) {
      // Train steam hiss & distant rhythmic station life
      this.playSteamHiss(0.14);
      this.addLoop(() => this.playTrainClatter(), 2600, true);
      this.addLoop(() => this.playStationChime(), 9500, false);
      this.addLoop(() => this.playSteamHiss(0.08), 6800, false);
    } else if (sceneNum === 2) {
      // Raindrops & faint passing road bumps
      this.addLoop(() => this.playRoadBump(), 3200, false);
    } else if (sceneNum === 3) {
      // Rare lonely echoing boot step in cold hall
      this.addLoop(() => this.playDistantFootstep(), 4200, true);
    } else if (sceneNum === 4) {
      // Distant park bird chirps
      this.addLoop(() => this.playDistantBird(), 3400, true);
    } else if (sceneNum === 5) {
      // Subtle porcelain cup/spoon clinks in café
      this.addLoop(() => this.playCafeClink(), 4600, true);
    } else if (sceneNum === 7) {
      // Circling crows overhead in the forest
      this.startCrows(1550, 0.19);
    }
  }

  /* ---------- Place-Specific Foley Synthesizers ---------- */
  playSteamHiss(vol = 0.12) {
    if (!this.ctx || !this.enabled || !this.whiteBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3200, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 1.4);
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

  playTrainClatter() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    // Soft distant iron rail double-thud
    [0, 0.22].forEach((offset) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(95, now + offset);
      osc.frequency.exponentialRampToValueAtTime(42, now + offset + 0.08);
      gain.gain.setValueAtTime(0.09, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.12);
    });
  }

  playStationChime() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    // Soft distant 2-note public announcement chime
    [523.25, 659.25].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + i * 0.34;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.032, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 1.1);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 1.15);
    });
  }

  playRoadBump() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(70, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.12);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playDistantFootstep() {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 380;
    filter.Q.value = 2.0;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.16);
  }

  playDistantBird() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 2400 + Math.random() * 900;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.19);
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.03);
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
    gain.gain.setValueAtTime(0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  triggerBloodPulse() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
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
      gain.gain.setValueAtTime(0.22, now + offset);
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
    const now = this.ctx.currentTime;
    this.tinnitusGain.gain.cancelScheduledValues(now);
    this.tinnitusGain.gain.setTargetAtTime(0.025, now, 1.4);
    this.bedGain.gain.setTargetAtTime(0.06, now, 1.1);
    this.triggerBloodPulse();
  }

  playGunshotAndSilence() {
    this.clearTimers();
    if (!this.ctx || !this.enabled || !this.whiteBuffer) return;
    const now = this.ctx.currentTime;

    this.tinnitusGain.gain.setTargetAtTime(0.0001, now + 0.05, 0.04);
    this.bedGain.gain.setTargetAtTime(0.0001, now + 0.05, 0.04);
    this.airGain.gain.setTargetAtTime(0.0001, now + 0.05, 0.04);
    this.droneGain.gain.setTargetAtTime(0.0001, now + 0.05, 0.04);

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
