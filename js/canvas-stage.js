/**
 * Santioni-Inspired Live Full-Viewport Atmospheric Canvas Stage
 * Renders:
 *  - Sweeping 3D-projected ink & wind ribbon curves (like Santioni's WanderUI wind-curves.json)
 *  - Scroll-velocity-reactive motion & subtle cursor parallax depth
 *  - Dynamic palette transitions: white wind strokes on #1d1d1d hero void,
 *    delicate ink wind & crow feathers on #f4f4f1 cream paper,
 *    and intense crimson (#c82924) + black swirling strokes in the forest climax.
 */

export class CanvasStage {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.scene = 0;
    this.time = 0;
    this.scrollVelocity = 0;
    this.targetMouseX = 0;
    this.targetMouseY = 0;
    this.mouseX = 0;
    this.mouseY = 0;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.ribbons = [];
    this.crows = [];

    this.resize();
    this.seedRibbons();
    this.seedCrows();

    window.addEventListener('resize', () => this.resize());
    window.addEventListener(
      'pointermove',
      (e) => {
        this.targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
        this.targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );

    if (!this.reducedMotion) {
      this.loop();
    }
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setScene(sceneNum) {
    this.scene = sceneNum;
  }

  pushScrollVelocity(v) {
    this.scrollVelocity = Math.max(-45, Math.min(45, this.scrollVelocity * 0.7 + v * 0.3));
  }

  seedRibbons() {
    // 14 organic 3D-like sweeping wind ribbon curves (Santioni WanderUI signature)
    this.ribbons = Array.from({ length: 14 }, (_, i) => ({
      yBase: (i / 14) * 1.15 - 0.08,
      amp: 26 + Math.random() * 68,
      freq: 0.0022 + Math.random() * 0.0028,
      speed: 0.006 + Math.random() * 0.011,
      phase: Math.random() * Math.PI * 2,
      thickness: 0.8 + Math.random() * 1.9,
      depth: 0.35 + Math.random() * 0.85,
      lengthRatio: 0.45 + Math.random() * 0.55,
      xOffset: Math.random() * 1.4 - 0.2,
    }));
  }

  seedCrows() {
    this.crows = Array.from({ length: 10 }, (_, i) => ({
      angle: (Math.PI * 2 * i) / 10 + Math.random() * 0.4,
      radius: 100 + Math.random() * Math.min(this.width || 1200, this.height || 800) * 0.36,
      speed: 0.0045 + Math.random() * 0.005,
      wingPhase: Math.random() * Math.PI * 2,
      size: 10 + Math.random() * 11,
    }));
  }

  drawRibbon(r, strokeStyle, alpha) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const parallaxX = this.mouseX * 28 * r.depth;
    const parallaxY = this.mouseY * 22 * r.depth;
    const scrollShift = this.scrollVelocity * 1.8 * r.depth;

    const startX = ((r.xOffset + this.time * r.speed * 0.14) % 1.5 - 0.25) * w + parallaxX;
    const span = w * r.lengthRatio;
    const y0 = r.yBase * h + parallaxY - scrollShift;

    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = r.thickness;
    ctx.lineCap = 'round';
    ctx.beginPath();

    const steps = 28;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = startX + t * span;
      const wave =
        Math.sin(x * r.freq + this.time * r.speed * 2.4 + r.phase) * r.amp +
        Math.cos(x * r.freq * 0.55 - this.time * r.speed) * (r.amp * 0.35);
      // Taper curve gently at ends
      const envelope = Math.sin(t * Math.PI);
      const y = y0 + wave * envelope;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  drawCrow(x, y, size, wing, rot, color, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(1.6, size * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const flap = Math.sin(wing) * size * 0.35;
    ctx.moveTo(-size, flap);
    ctx.quadraticCurveTo(-size * 0.45, -size * 0.44, 0, 0);
    ctx.quadraticCurveTo(size * 0.45, -size * 0.44, size, flap);
    ctx.stroke();
    ctx.restore();
  }

  loop() {
    this.time += 1;
    this.scrollVelocity *= 0.9;
    this.mouseX += (this.targetMouseX - this.mouseX) * 0.06;
    this.mouseY += (this.targetMouseY - this.mouseY) * 0.06;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Scene 0 (Hero Charcoal Void): Sweeping white 3D wind ribbons (exact Santioni WanderUI feel)
    if (this.scene === 0) {
      for (const r of this.ribbons) {
        this.drawRibbon(r, '#f4f4f1', 0.14 + r.depth * 0.22);
      }
    }
    // Scenes 1–5 (Cream Paper Comic): Ultra-subtle graphite wind lines drifting in the gutters
    else if (this.scene >= 1 && this.scene <= 5) {
      for (let i = 0; i < 6; i++) {
        const r = this.ribbons[i];
        this.drawRibbon(r, '#1d1d1d', 0.06 + r.depth * 0.05);
      }
    }
    // Scene 6 (Night Bus & House): Cold pale wind streaks
    else if (this.scene === 6) {
      for (let i = 0; i < 8; i++) {
        const r = this.ribbons[i];
        this.drawRibbon(r, '#e6e4de', 0.1 + r.depth * 0.1);
      }
    }
    // Scene 7 (Crimson & Black Forest Climax): Swirling crimson & charcoal ribbons + circling crows
    else if (this.scene === 7) {
      for (let i = 0; i < this.ribbons.length; i++) {
        const r = this.ribbons[i];
        const col = i % 3 === 0 ? '#c82924' : '#f4f4f1';
        this.drawRibbon(r, col, i % 3 === 0 ? 0.32 : 0.12);
      }
      const cx = this.width * 0.5 + this.mouseX * 18;
      const cy = this.height * 0.48 + this.mouseY * 14;
      for (const c of this.crows) {
        c.angle += c.speed;
        c.wingPhase += 0.075;
        const x = cx + Math.cos(c.angle) * c.radius;
        const y = cy + Math.sin(c.angle) * (c.radius * 0.6);
        this.drawCrow(x, y, c.size * 1.2, c.wingPhase, c.angle + Math.PI / 2, '#0a0a0a', 0.85);
      }
    }

    requestAnimationFrame(() => this.loop());
  }
}
