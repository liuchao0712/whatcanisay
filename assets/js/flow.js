import { prefersReducedMotion } from './utils.js';

const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const rand = (min, max) => min + Math.random() * (max - min);

const PALETTES = {
  ember: {
    label: '余烬 / Ember',
    colors: ['#ff6b3d', '#ffd166', '#d7ff4a', '#ff4d2e', '#ffe8c2', '#ff9e57'],
  },
  neon: {
    label: '霓虹 / Neon',
    colors: ['#45d7ff', '#7c5cff', '#ff6ad5', '#b8fffb', '#bc8cff'],
  },
  moon: {
    label: '月白 / Moon',
    colors: ['#f4efe4', '#a7b8ff', '#ff9a78', '#fff2d7', '#8ca2ff'],
  },
};

const PREVIEW_COLORS = ['#161512', '#2d4bff', '#ff5b36', '#161512', '#2d4bff', '#ec4821'];

/**
 * A small, dependency-free flow-field particle system.
 * Used both for the acid-green cover teaser and the large interactive stage.
 */
class FlowField {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) return;

    this.opts = {
      interactive: false,
      paused: false,
      preview: false,
      maxParticles: 1000,
      minParticles: 220,
      density: 520,
      background: '#11100f',
      trailAlpha: 0.12,
      composite: 'lighter',
      pointerRadius: 0.21,
      sizeMultiplier: 1,
      lineAlpha: 0.75,
      speed: 1,
      burstCount: 90,
      dprCap: 2,
      noiseScale: 0.0022,
      ...options,
    };

    this.colors = options.colors || PALETTES[options.palette || 'ember'].colors;
    this.particles = [];
    this.raf = 0;
    this.lastTime = 0;
    this.inView = false;
    this.inViewInitialised = false;
    this.paused = Boolean(this.opts.paused);
    this.hasDrawn = false;
    this.pointer = { x: 0, y: 0, active: false };
    this.burstCursor = 0;
    this.width = 1;
    this.height = 1;
    this.resizeRaf = 0;

    this.onVisibility = () => {
      if (document.hidden) {
        this.cancel();
      } else {
        this.lastTime = 0;
        this.start();
      }
    };
    this.onResize = () => {
      if (this.resizeRaf) return;
      this.resizeRaf = requestAnimationFrame(() => {
        this.resizeRaf = 0;
        this.resize();
      });
    };

    this.loop = this.loop.bind(this);
    this.resize();
    this.initParticles();
    // Give decorative previews a settled composition on their very first frame.
    if (this.opts.preview) this.primeStatic();
    this.bindEvents();
    this.observe();
  }

  bindEvents() {
    if ('ResizeObserver' in window) {
      this.resizeObserver = new ResizeObserver(this.onResize);
      this.resizeObserver.observe(this.canvas);
    } else {
      window.addEventListener('resize', this.onResize, { passive: true });
    }
    document.addEventListener('visibilitychange', this.onVisibility);

    if (!this.opts.interactive) return;

    const setPointer = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = event.clientX - rect.left;
      this.pointer.y = event.clientY - rect.top;
      this.pointer.active = true;
    };

    this.canvas.addEventListener('pointerenter', (event) => {
      setPointer(event);
      if (event.pointerType === 'mouse') this.pointer.active = true;
    });
    this.canvas.addEventListener('pointermove', (event) => {
      setPointer(event);
      if (this.opts.preview) return;
      this.dispatchInteract();
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.pointer.active = false;
    });
    this.canvas.addEventListener('pointercancel', () => {
      this.pointer.active = false;
    });
    this.canvas.addEventListener('pointerdown', (event) => {
      setPointer(event);
      this.dispatchInteract();
      if (!this.paused && this.inView) {
        this.burst(this.pointer.x, this.pointer.y, this.opts.burstCount);
      }
    });
  }

  dispatchInteract() {
    this.canvas.dispatchEvent(new CustomEvent('flow:interact'));
  }

  observe() {
    if (!('IntersectionObserver' in window)) {
      this.setInView(true);
      return;
    }
    this.observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      this.setInView(entry.isIntersecting);
    }, { threshold: 0.02, rootMargin: '40px 0px' });
    this.observer.observe(this.canvas);
  }

  setInView(inView) {
    if (this.inView === inView && this.inViewInitialised) return;
    this.inView = inView;
    this.inViewInitialised = true;
    if (!inView) {
      this.cancel();
      return;
    }
    if (this.paused) {
      if (!this.hasDrawn) this.primeStatic();
    } else {
      this.start();
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, this.opts.dprCap);

    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.round(width * dpr));
    this.canvas.height = Math.max(1, Math.round(height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.clearHard();
    this.hasDrawn = false;
    if (this.particles.length) this.initParticles();
    if (this.inView && this.paused) this.primeStatic();
  }

  initParticles() {
    const target = Math.round((this.width * this.height) / this.opts.density);
    const count = clamp(target, this.opts.minParticles, this.opts.maxParticles);
    this.particles = Array.from({ length: count }, () => this.makeParticle());
    this.burstCursor = 0;
  }

  makeParticle() {
    const x = Math.random() * this.width;
    const y = Math.random() * this.height;
    return {
      x, y, px: x, py: y,
      vx: rand(-0.5, 0.5),
      vy: rand(-0.5, 0.5),
      size: rand(0.55, 1.6) * this.opts.sizeMultiplier,
      color: this.colors[Math.floor(Math.random() * this.colors.length)],
      alpha: rand(0.38, 0.9) * this.opts.lineAlpha,
    };
  }

  resetParticle(particle) {
    const x = Math.random() * this.width;
    const y = Math.random() * this.height;
    particle.x = x;
    particle.y = y;
    particle.px = x;
    particle.py = y;
    particle.vx = rand(-0.5, 0.5);
    particle.vy = rand(-0.5, 0.5);
    particle.size = rand(0.55, 1.6) * this.opts.sizeMultiplier;
    particle.color = this.colors[Math.floor(Math.random() * this.colors.length)];
    particle.alpha = rand(0.38, 0.9) * this.opts.lineAlpha;
    return particle;
  }

  burst(x, y, count = 90) {
    const particles = this.particles;
    if (!particles.length) return;
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * TAU;
      const speed = rand(1.6, 7.2);
      const p = particles[(this.burstCursor + i) % particles.length];
      p.x = x + Math.cos(angle) * rand(0, 4);
      p.y = y + Math.sin(angle) * rand(0, 4);
      p.px = x;
      p.py = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.size = rand(0.65, 1.8) * this.opts.sizeMultiplier;
      p.color = this.colors[Math.floor(Math.random() * this.colors.length)];
      p.alpha = rand(0.62, 1) * this.opts.lineAlpha;
    }
    this.burstCursor = (this.burstCursor + count) % particles.length;
  }

  /* ── Rendering primitives ─────────────────────────────── */
  clearHard() {
    const { ctx, canvas } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = this.opts.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  fade() {
    const { ctx, canvas, opts } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = opts.trailAlpha;
    ctx.fillStyle = opts.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  fieldAngle(x, y, phase) {
    const s = this.opts.noiseScale;
    const nx = x * s;
    const ny = y * s;
    return (
      Math.sin(nx + phase) * 1.1 +
      Math.cos(ny * 1.27 - phase * 1.25) * 1.08 +
      Math.sin((nx + ny) * 0.58 + phase * 0.72) * 1.2
    );
  }

  advance(dt, phase) {
    const { width, height, opts, pointer } = this;
    const radius = Math.min(width, height) * opts.pointerRadius;
    const radiusSq = radius * radius;
    const phaseShift = phase * 0.00024;
    const accel = 0.115 * opts.speed * dt;
    const damping = Math.pow(0.962, dt);

    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      p.px = p.x;
      p.py = p.y;

      const angle = this.fieldAngle(p.x, p.y, phaseShift);
      p.vx += Math.cos(angle) * accel;
      p.vy += Math.sin(angle) * accel;

      if (pointer.active) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < radiusSq && distSq > 0.5) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / radius) * 1.0 * dt;
          const tangentX = -dy / dist;
          const tangentY = dx / dist;
          const pushX = dx / dist;
          const pushY = dy / dist;
          p.vx += (tangentX * 1.15 + pushX * 0.22) * force;
          p.vy += (tangentY * 1.15 + pushY * 0.22) * force;
        }
      }

      p.vx *= damping;
      p.vy *= damping;
      p.x += p.vx * dt * opts.speed;
      p.y += p.vy * dt * opts.speed;

      if (p.x < -16 || p.x > width + 16 || p.y < -16 || p.y > height + 16) {
        this.resetParticle(p);
      }
    }
  }

  render() {
    const { ctx, opts } = this;
    ctx.save();
    ctx.globalCompositeOperation = opts.composite;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (opts.interactive && this.pointer.active) {
      const radius = Math.min(this.width, this.height) * opts.pointerRadius;
      const glow = ctx.createRadialGradient(this.pointer.x, this.pointer.y, 0, this.pointer.x, this.pointer.y, radius);
      glow.addColorStop(0, 'rgba(255, 244, 225, 0.055)');
      glow.addColorStop(0.55, 'rgba(255, 244, 225, 0.022)');
      glow.addColorStop(1, 'rgba(255, 244, 225, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(this.pointer.x, this.pointer.y, radius, 0, TAU);
      ctx.fill();
    }

    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      ctx.globalAlpha = p.alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  primeStatic() {
    if (!this.particles.length) return;
    this.pointer.active = false;
    // Let the field settle into pleasing, stable-looking streamlines.
    for (let i = 0; i < 72; i += 1) this.advance(1, i * 16);
    this.clearHard();
    this.render();
    this.hasDrawn = true;
  }

  loop(now) {
    this.raf = 0;
    if (this.paused || !this.inView || document.hidden) return;
    this.raf = requestAnimationFrame(this.loop);
    if (document.documentElement.classList.contains('dialog-open')) {
      this.lastTime = 0;
      return;
    }
    const delta = this.lastTime ? clamp((now - this.lastTime) / 16.6667, 0.35, 2) : 1;
    this.lastTime = now;
    this.fade();
    this.advance(delta, now);
    this.render();
    this.hasDrawn = true;
  }

  start() {
    if (this.raf || this.paused || !this.inView || document.hidden) return;
    this.lastTime = 0;
    this.raf = requestAnimationFrame(this.loop);
  }

  cancel() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (this.paused) {
      this.cancel();
      this.pointer.active = false;
    } else if (this.inView) {
      this.start();
    }
  }

  setPalette(name) {
    const palette = PALETTES[name];
    if (!palette) return;
    this.colors = palette.colors;
    this.particles.forEach((p) => {
      p.color = this.colors[Math.floor(Math.random() * this.colors.length)];
    });
    if (!this.hasDrawn) return;
    if (this.paused || !this.inView) {
      this.clearHard();
      this.render();
    }
  }

  reset() {
    this.clearHard();
    this.initParticles();
    this.hasDrawn = false;
    if (this.paused || !this.inView) {
      if (this.inView) this.primeStatic();
    } else {
      for (let i = 0; i < 24; i += 1) this.advance(1, 0);
      this.clearHard();
      this.render();
      this.hasDrawn = true;
    }
  }
}

export function initFlow() {
  const reduced = prefersReducedMotion();

  // Teaser previews inside the Flow project cover.
  document.querySelectorAll('[data-flow-preview]').forEach((canvas) => {
    new FlowField(canvas, {
      preview: true,
      paused: reduced,
      colors: PREVIEW_COLORS,
      background: '#d7ff4a',
      trailAlpha: 0.13,
      composite: 'source-over',
      maxParticles: 280,
      minParticles: 95,
      density: 1550,
      lineAlpha: 0.84,
      sizeMultiplier: 1.15,
      speed: 0.95,
      pointerRadius: 0.001,
      dprCap: 1.6,
    });
  });

  const canvas = document.getElementById('flow-canvas');
  if (!canvas) return null;

  const stage = canvas.closest('.flow-stage');
  const hint = stage ? stage.querySelector('[data-flow-hint]') : null;
  const toggle = document.querySelector('[data-flow-toggle]');
  const toggleLabel = toggle ? toggle.querySelector('[data-flow-toggle-label]') : null;
  const status = document.querySelector('[data-flow-status]');
  const resetButton = document.querySelector('[data-flow-reset]');
  const paletteName = document.querySelector('[data-flow-palette-name]');
  const swatches = Array.from(document.querySelectorAll('[data-flow-palette]'));

  const field = new FlowField(canvas, {
    interactive: true,
    paused: reduced,
    palette: 'ember',
    maxParticles: 1300,
    minParticles: 420,
    density: 480,
    pointerRadius: 0.22,
    trailAlpha: 0.115,
    burstCount: 96,
    dprCap: 2,
  });

  let userPaused = reduced;

  const syncUi = () => {
    if (toggle) toggle.classList.toggle('is-paused', userPaused);
    if (toggleLabel) toggleLabel.textContent = userPaused ? '播放' : '暂停';
    if (status) status.textContent = userPaused ? 'PAUSED' : 'FLOWING';
    if (stage) stage.classList.toggle('is-paused', userPaused);
  };

  const hideHint = () => {
    if (hint) hint.classList.add('is-hidden');
  };

  syncUi();

  if (toggle) {
    toggle.addEventListener('click', () => {
      userPaused = !userPaused;
      field.setPaused(userPaused);
      syncUi();
      hideHint();
    });
  }

  if (resetButton) {
    resetButton.addEventListener('click', () => {
      field.reset();
      hideHint();
    });
  }

  swatches.forEach((button) => {
    button.addEventListener('click', () => {
      const name = button.dataset.flowPalette;
      if (!PALETTES[name]) return;
      swatches.forEach((item) => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (paletteName) paletteName.textContent = PALETTES[name].label;
      field.setPalette(name);
    });
  });

  canvas.addEventListener('flow:interact', hideHint);

  return field;
}
