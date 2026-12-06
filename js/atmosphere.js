/**
 * Atmospheric Canvas & Floating Symbolic Ink Motifs (inspired by The Boat)
 * Renders scene-reactive elements:
 * - Floating black crow feathers drifting across the screen (recurring omen)
 * - Drifting pale autumn ink leaves in the park (Scene 4)
 * - Rising cigarette ash & tiny muted crimson embers (Scenes 1 & 7)
 * - Slanted ink rain streaks (Scene 2) & twilight bus streaks (Scene 6)
 * - Circling black crows overhead (Scenes 2 & 7)
 */

export class Atmosphere {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scene = 1;
    this.particles = [];
    this.motifs = [];
    this.crows = [];
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.rafId = null;
    this.width = 0;
    this.height = 0;
    this.time = 0;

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
    this.particles = Array.from({ length: 58 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: 0.4 + Math.random() * 0.8,
      size: 1 + Math.random() * 2,
      alpha: 0.08 + Math.random() * 0.24,
      isEmber: Math.random() < 0.16,
    }));
  }

  seedMotifs() {
    // Floating symbolic ink elements (crow feathers & autumn leaves)
    this.motifs = Array.from({ length: 14 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      size: 10 + Math.random() * 14,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.012,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.4 + Math.random() * 0.9,
      fallSpeed: 0.35 + Math.random() * 0.55,
      alpha: 0.28 + Math.random() * 0.42,
    }));
  }

  seedCrows() {
    this.crows = Array.from({ length: 9 }, (_, i) => ({
      angle: (Math.PI * 2 * i) / 9 + Math.random() * 0.5,
      radius: 90 + Math.random() * Math.min(this.width, this.height) * 0.34,
      speed: 0.004 + Math.random() * 0.005,
      wingPhase: Math.random() * Math.PI * 2,
      size: 10 + Math.random() * 10,
      driftX: Math.random() * this.width,
      driftY: 80 + Math.random() * (this.height * 0.45),
    }));
  }

  drawCrowFeather(x, y, size, angle, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Feather vane (dark ink silhouette with subtle pale edge)
    ctx.fillStyle = '#0c0d10';
    ctx.strokeStyle = 'rgba(200, 196, 186, 0.22)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.quadraticCurveTo(-size * 0.2, -size * 0.36, size * 0.85, -size * 0.06);
    ctx.quadraticCurveTo(size * 0.2, size * 0.34, -size, 0);
    ctx.fill();
    ctx.stroke();

    // Central quill shaft
    ctx.strokeStyle = 'rgba(215, 210, 200, 0.35)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-size * 1.15, size * 0.04);
    ctx.quadraticCurveTo(0, -size * 0.04, size * 0.82, -size * 0.04);
    ctx.stroke();

    ctx.restore();
  }

  drawAutumnLeaf(x, y, size, angle, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    ctx.fillStyle = 'rgba(138, 122, 98, 0.45)';
    ctx.strokeStyle = 'rgba(220, 210, 192, 0.25)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-size * 0.65, 0);
    ctx.quadraticCurveTo(0, -size * 0.5, size * 0.7, 0);
    ctx.quadraticCurveTo(0, size * 0.5, -size * 0.65, 0);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  drawCrow(x, y, size, wing, rotation = 0, alpha = 0.7) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.strokeStyle = `rgba(6, 7, 9, ${alpha})`;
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
    this.time += 0.016;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Scene-specific ambient particles (rain, embers, mist, bus streaks)
    for (const p of this.particles) {
      if (this.scene === 2) {
        p.x -= 2.6;
        p.y += 9.5;
        ctx.strokeStyle = `rgba(190, 200, 212, ${p.alpha * 0.65})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + 3.5, p.y - 14);
        ctx.stroke();
      } else if (this.scene === 6) {
        p.x -= 3.2;
        p.y += 0.15;
        ctx.fillStyle = `rgba(195, 175, 138, ${p.alpha * 0.32})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size * 7, p.size * 1.1, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if ((this.scene === 1 || this.scene === 7) && p.isEmber) {
        // Subtle rising muted-crimson cigarette/blood embers
        p.x += Math.sin(this.time + p.y * 0.01) * 0.35;
        p.y -= p.vy * 0.65;
        ctx.fillStyle = `rgba(178, 52, 52, ${p.alpha * 1.25})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.95, 0, Math.PI * 2);
        ctx.fill();
      } else {
        p.x += p.vx;
        p.y -= p.vy * 0.25;
        ctx.fillStyle = `rgba(210, 206, 198, ${p.alpha * 0.5})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      if (p.y > this.height + 20) p.y = -20;
      if (p.y < -20) p.y = this.height + 20;
      if (p.x < -30) p.x = this.width + 30;
      if (p.x > this.width + 30) p.x = -30;
    }

    // 2. Floating symbolic ink motifs (like the flowers in The Boat)
    const showFeathers = this.scene === 2 || this.scene === 3 || this.scene === 6 || this.scene === 7;
    const showLeaves = this.scene === 4;

    if (showFeathers || showLeaves) {
      const count = this.scene === 7 ? this.motifs.length : Math.floor(this.motifs.length * 0.65);
      for (let i = 0; i < count; i++) {
        const m = this.motifs[i];
        m.swayPhase += 0.014;
        m.x += Math.sin(m.swayPhase) * m.swayAmp - 0.22;
        m.y += m.fallSpeed;
        m.angle += m.spin;

        if (m.y > this.height + 30) {
          m.y = -30;
          m.x = Math.random() * this.width;
        }
        if (m.x < -40) m.x = this.width + 40;
        if (m.x > this.width + 40) m.x = -40;

        if (showLeaves) {
          this.drawAutumnLeaf(m.x, m.y, m.size, m.angle, m.alpha * 0.9);
        } else {
          this.drawCrowFeather(m.x, m.y, m.size, m.angle, m.alpha);
        }
      }
    }

    // 3. Drifting crow silhouettes in Scene 2 (passing forest)
    if (this.scene === 2) {
      for (const c of this.crows) {
        c.driftX -= 1.35;
        c.wingPhase += 0.08;
        if (c.driftX < -40) {
          c.driftX = this.width + 40;
          c.driftY = 70 + Math.random() * (this.height * 0.4);
        }
        this.drawCrow(c.driftX, c.driftY, c.size * 0.9, c.wingPhase, -0.08, 0.55);
      }
    }

    // 4. Circling crows overhead in Scene 7 (forest awakening)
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

    this.rafId = requestAnimationFrame(() => this.loop());
  }
}
