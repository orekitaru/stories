/**
 * Realistic Viscous Blood Flow Canvas Renderer (Chapter VII Finale)
 * Simulates staggered dark-crimson rivulets creeping downward from the top edge
 * with organic wobble, bulbous teardrop tips, venous depth gradients, subtle wet
 * sheen, and top-down pooling—persisting even if the reader scrolls back up.
 */

export class BloodFlow {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.active = false;
    this.rafId = null;
    this.width = 0;
    this.height = 0;
    this.elapsed = 0;
    this.streams = [];
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  seedStreams() {
    const count = Math.max(28, Math.floor(this.width / 26));
    this.streams = [];

    for (let i = 0; i < count; i++) {
      const spreadX = (i / count) * this.width + (Math.random() - 0.5) * 32;
      const isThick = Math.random() < 0.34;
      const baseRadius = isThick ? 10 + Math.random() * 18 : 2.5 + Math.random() * 7;

      this.streams.push({
        x: spreadX,
        y: -baseRadius * 2,
        baseRadius,
        speed: isThick ? 0.45 + Math.random() * 0.75 : 0.75 + Math.random() * 1.45,
        delay: Math.random() * 110, // staggered start frames
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleFreq: 0.02 + Math.random() * 0.025,
        wobbleAmp: 0.35 + Math.random() * 0.9,
        pauseTimer: 0,
        trail: [{ x: spreadX, y: -baseRadius * 2, r: baseRadius }],
        maxY: this.height * (0.45 + Math.random() * 0.75),
      });
    }
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.elapsed = 0;
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.seedStreams();

    if (this.reducedMotion) {
      // Static subtle dark crimson top bleed for reduced-motion users
      const grad = this.ctx.createLinearGradient(0, 0, 0, this.height * 0.6);
      grad.addColorStop(0, 'rgba(65, 4, 6, 0.9)');
      grad.addColorStop(0.55, 'rgba(105, 8, 10, 0.55)');
      grad.addColorStop(1, 'rgba(105, 8, 10, 0)');
      this.ctx.fillStyle = grad;
      this.ctx.fillRect(0, 0, this.width, this.height * 0.6);
      return;
    }

    this.loop();
  }

  reset() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.streams = [];
    this.elapsed = 0;
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  loop() {
    if (!this.active) return;
    this.elapsed += 1;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Slow, heavy pooling sheet descending from the very top edge
    const poolDepth = Math.min(this.height * 0.72, this.elapsed * 0.55);
    const poolGrad = ctx.createLinearGradient(0, 0, 0, poolDepth + 90);
    poolGrad.addColorStop(0, 'rgba(34, 2, 3, 0.95)');
    poolGrad.addColorStop(0.55, 'rgba(78, 5, 7, 0.88)');
    poolGrad.addColorStop(0.85, 'rgba(116, 10, 12, 0.55)');
    poolGrad.addColorStop(1, 'rgba(116, 10, 12, 0)');
    ctx.fillStyle = poolGrad;
    ctx.fillRect(0, 0, this.width, poolDepth + 90);

    // 2. Update and draw each viscous blood rivulet
    for (const s of this.streams) {
      if (this.elapsed < s.delay) continue;

      // Occasional surface-tension hesitation before breaking downward again
      if (s.y < s.maxY) {
        if (s.pauseTimer > 0) {
          s.pauseTimer -= 1;
        } else {
          if (Math.random() < 0.018) {
            s.pauseTimer = 10 + Math.floor(Math.random() * 28);
          } else {
            s.wobblePhase += s.wobbleFreq;
            const gravityBoost = 1 + (s.y / this.height) * 0.35;
            s.y += s.speed * gravityBoost;
            s.x += Math.sin(s.wobblePhase) * s.wobbleAmp;

            // Stream thins slightly as it stretches, bulging at the leading droplet
            const progress = Math.min(1, s.y / s.maxY);
            const r = Math.max(1.4, s.baseRadius * (1 - progress * 0.42));
            s.trail.push({ x: s.x, y: s.y, r });
            if (s.trail.length > 260) s.trail.shift();
          }
        }
      }

      if (s.trail.length < 2) continue;

      // Draw translucent crimson outer wet edge
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < s.trail.length; i++) {
        const prev = s.trail[i - 1];
        const curr = s.trail[i];

        ctx.strokeStyle = 'rgba(118, 9, 11, 0.72)';
        ctx.lineWidth = curr.r * 2.15;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();

        // Deeper venous dark-maroon core
        ctx.strokeStyle = 'rgba(48, 3, 5, 0.85)';
        ctx.lineWidth = curr.r * 1.15;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }

      // Bulbous leading teardrop tip (surface-tension meniscus)
      const head = s.trail[s.trail.length - 1];
      const dropR = head.r * 1.38;
      const dropGrad = ctx.createRadialGradient(
        head.x - dropR * 0.28,
        head.y - dropR * 0.25,
        dropR * 0.1,
        head.x,
        head.y,
        dropR
      );
      dropGrad.addColorStop(0, 'rgba(165, 22, 24, 0.92)');
      dropGrad.addColorStop(0.55, 'rgba(92, 6, 8, 0.95)');
      dropGrad.addColorStop(1, 'rgba(32, 2, 3, 0.92)');

      ctx.fillStyle = dropGrad;
      ctx.beginPath();
      ctx.ellipse(head.x, head.y, dropR * 0.92, dropR * 1.22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny wet specular highlight on the droplet meniscus
      ctx.fillStyle = 'rgba(220, 95, 95, 0.22)';
      ctx.beginPath();
      ctx.ellipse(
        head.x - dropR * 0.28,
        head.y - dropR * 0.15,
        Math.max(0.8, dropR * 0.18),
        Math.max(1.4, dropR * 0.36),
        -0.25,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    this.rafId = requestAnimationFrame(() => this.loop());
  }
}
