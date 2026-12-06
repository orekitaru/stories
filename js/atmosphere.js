/**
 * Pure Black & White Floating Ink Motifs (Blood Red ONLY in Chapter 7)
 * Calm dream chapters: subtle drifting ink leaves (Ch 4) and light rain (Ch 2).
 * Glitch & Finale chapters: tumbling black crow feathers (Ch 2, 6, 7) and
 * circling crows overhead (Ch 7).
 */

export class Atmosphere {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scene = 0;
    this.particles = [];
    this.motifs = [];
    this.crows = [];
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.width = 0;
    this.height = 0;

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.seedParticles();
    this.seedMotifs();
    this.seedCrows();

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

  seedParticles() {
    this.particles = Array.from({ length: 42 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: 0.4 + Math.random() * 0.7,
      size: 1 + Math.random() * 1.8,
      alpha: 0.08 + Math.random() * 0.2,
    }));
  }

  seedMotifs() {
    this.motifs = Array.from({ length: 12 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      size: 9 + Math.random() * 12,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.011,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.4 + Math.random() * 0.85,
      fallSpeed: 0.32 + Math.random() * 0.5,
      alpha: 0.22 + Math.random() * 0.36,
    }));
  }

  seedCrows() {
    this.crows = Array.from({ length: 9 }, (_, i) => ({
      angle: (Math.PI * 2 * i) / 9 + Math.random() * 0.5,
      radius: 90 + Math.random() * Math.min(this.width, this.height) * 0.34,
      speed: 0.004 + Math.random() * 0.005,
      wingPhase: Math.random() * Math.PI * 2,
      size: 10 + Math.random() * 10,
    }));
  }

  drawCrowFeather(x, y, size, angle, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#111111';
    ctx.strokeStyle = 'rgba(200, 200, 200, 0.25)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.quadraticCurveTo(-size * 0.2, -size * 0.34, size * 0.85, -size * 0.05);
    ctx.quadraticCurveTo(size * 0.2, size * 0.32, -size, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawInkLeaf(x, y, size, angle, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(30, 30, 30, 0.28)';
    ctx.beginPath();
    ctx.moveTo(-size * 0.6, 0);
    ctx.quadraticCurveTo(0, -size * 0.48, size * 0.65, 0);
    ctx.quadraticCurveTo(0, size * 0.48, -size * 0.6, 0);
    ctx.fill();
    ctx.restore();
  }

  drawCrow(x, y, size, wing, rotation = 0, alpha = 0.82) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.strokeStyle = `rgba(10, 10, 10, ${alpha})`;
    ctx.lineWidth = Math.max(1.6, size * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const flap = Math.sin(wing) * size * 0.35;
    ctx.moveTo(-size, flap);
    ctx.quadraticCurveTo(-size * 0.45, -size * 0.42, 0, 0);
    ctx.quadraticCurveTo(size * 0.45, -size * 0.42, size, flap);
    ctx.stroke();
    ctx.restore();
  }

  loop() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Keep the black opening screen completely pure and still
    if (this.scene === 0) {
      requestAnimationFrame(() => this.loop());
      return;
    }

    // Subtle monochrome particles
    if (this.scene === 2 || this.scene === 6) {
      for (const p of this.particles) {
        if (this.scene === 2) {
          p.x -= 2.2;
          p.y += 8.5;
          ctx.strokeStyle = `rgba(30, 30, 30, ${p.alpha * 0.55})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + 3, p.y - 12);
          ctx.stroke();
        } else {
          p.x -= 3.2;
          p.y += 0.1;
          ctx.fillStyle = `rgba(220, 220, 220, ${p.alpha * 0.25})`;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.size * 7, p.size, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (p.y > this.height + 20) p.y = -20;
        if (p.x < -30) p.x = this.width + 30;
      }
    }

    // Floating monochrome leaves (Ch 4) or crow feathers (Ch 2, 6, 7)
    const showLeaves = this.scene === 4;
    const showFeathers = this.scene === 2 || this.scene === 6 || this.scene === 7;
    if (showLeaves || showFeathers) {
      const count = this.scene === 7 ? this.motifs.length : 7;
      for (let i = 0; i < count; i++) {
        const m = this.motifs[i];
        m.swayPhase += 0.014;
        m.x += Math.sin(m.swayPhase) * m.swayAmp - 0.18;
        m.y += m.fallSpeed;
        m.angle += m.spin;
        if (m.y > this.height + 30) { m.y = -30; m.x = Math.random() * this.width; }
        if (m.x < -40) m.x = this.width + 40;
        if (m.x > this.width + 40) m.x = -40;
        if (showLeaves) this.drawInkLeaf(m.x, m.y, m.size, m.angle, m.alpha);
        else this.drawCrowFeather(m.x, m.y, m.size, m.angle, m.alpha);
      }
    }

    // Circling crows overhead in Ch 7
    if (this.scene === 7) {
      const cx = this.width * 0.5;
      const cy = this.height * 0.48;
      for (const c of this.crows) {
        c.angle += c.speed;
        c.wingPhase += 0.075;
        const x = cx + Math.cos(c.angle) * c.radius;
        const y = cy + Math.sin(c.angle) * (c.radius * 0.62);
        this.drawCrow(x, y, c.size * 1.25, c.wingPhase, c.angle + Math.PI / 2, 0.88);
      }
    }

    requestAnimationFrame(() => this.loop());
  }
}
