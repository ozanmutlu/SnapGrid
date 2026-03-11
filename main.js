/* ═══════════════════════════════════════════════════════════════
   SnapGrid — Landing Page Interactions
   ═══════════════════════════════════════════════════════════════ */

(() => {
  'use strict';

  /* ── Game Colors (from Unity ColorPalette.cs) ──────────────── */
  const COLORS = [
    '#FA5959', '#D92659', '#FA73AD', '#FA9E38',
    '#FCD940', '#E0B826', '#ADEB59', '#59E08C',
    '#26A66B', '#40E0E0', '#59B8F2', '#387AE0',
    '#946BEB', '#BF59E0', '#EB59C7', '#40C7AD',
  ];

  /* ── Shape Definitions (subset from Unity ShapeDatabase.cs) ── */
  const SHAPES = [
    [[0,0],[0,1]],                              // H2
    [[0,0],[1,0]],                              // V2
    [[0,0],[0,1],[0,2]],                        // H3
    [[0,0],[1,0],[2,0]],                        // V3
    [[0,0],[0,1],[1,0],[1,1]],                  // Sq2
    [[0,0],[1,0],[1,1]],                        // L
    [[0,0],[0,1],[1,0]],                        // LR
    [[0,0],[0,1],[1,1]],                        // LF
    [[0,0],[0,1],[0,2],[1,1]],                  // T
    [[0,1],[1,0],[1,1],[1,2]],                  // TD
    [[0,0],[1,0],[2,0],[2,1]],                  // BigL
    [[0,0],[0,1],[0,2],[0,3]],                  // H4
    [[0,0],[1,0],[2,0],[3,0]],                  // V4
    [[0,1],[1,0],[1,1],[1,2],[2,1]],            // Plus
    [[0,0],[1,0],[2,0],[2,1],[2,2]],            // BigL2
  ];

  /* ── Animated Grid ─────────────────────────────────────────── */
  class GridAnimation {
    constructor(container) {
      this.size = 9;
      this.grid = [];
      this.cells = [];
      this.container = container;
      this.running = false;
      this.paused = false;
      this.init();
    }

    init() {
      for (let r = 0; r < this.size; r++) {
        this.grid[r] = [];
        this.cells[r] = [];
        for (let c = 0; c < this.size; c++) {
          this.grid[r][c] = null;
          const cell = document.createElement('div');
          cell.className = 'grid-cell';
          this.container.appendChild(cell);
          this.cells[r][c] = cell;
        }
      }
    }

    async start() {
      this.running = true;
      // Initial delay so the page entrance animation plays first
      await this.sleep(1200);

      while (this.running) {
        if (this.paused) {
          await this.sleep(200);
          continue;
        }
        const placed = await this.placeRandomShape();
        if (!placed) {
          await this.clearBoard();
          await this.sleep(600);
        } else {
          await this.sleep(900);
        }
      }
    }

    stop() { this.running = false; }

    async placeRandomShape() {
      const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const pos = this.findPosition(shape);

      if (!pos) return false;

      // Place cells with staggered animation
      for (let i = 0; i < shape.length; i++) {
        const [dr, dc] = shape[i];
        const r = pos.r + dr;
        const c = pos.c + dc;
        this.grid[r][c] = color;
        const cell = this.cells[r][c];
        cell.style.backgroundColor = color;
        cell.classList.remove('clearing');
        cell.classList.add('filled');
        if (i < shape.length - 1) await this.sleep(55);
      }

      // Check and clear completed lines
      await this.sleep(250);
      await this.clearLines();
      return true;
    }

    findPosition(shape) {
      // Try random positions first for visual variety
      for (let attempt = 0; attempt < 40; attempt++) {
        const r = Math.floor(Math.random() * this.size);
        const c = Math.floor(Math.random() * this.size);
        if (this.canPlace(r, c, shape)) return { r, c };
      }
      // Exhaustive fallback
      for (let r = 0; r < this.size; r++) {
        for (let c = 0; c < this.size; c++) {
          if (this.canPlace(r, c, shape)) return { r, c };
        }
      }
      return null;
    }

    canPlace(or, oc, shape) {
      for (const [dr, dc] of shape) {
        const r = or + dr;
        const c = oc + dc;
        if (r < 0 || r >= this.size || c < 0 || c >= this.size) return false;
        if (this.grid[r][c] !== null) return false;
      }
      return true;
    }

    async clearLines() {
      const toClear = new Set();

      // Check rows
      for (let r = 0; r < this.size; r++) {
        if (this.grid[r].every(v => v !== null)) {
          for (let c = 0; c < this.size; c++) toClear.add(r * this.size + c);
        }
      }

      // Check columns
      for (let c = 0; c < this.size; c++) {
        let full = true;
        for (let r = 0; r < this.size; r++) {
          if (this.grid[r][c] === null) { full = false; break; }
        }
        if (full) {
          for (let r = 0; r < this.size; r++) toClear.add(r * this.size + c);
        }
      }

      if (toClear.size === 0) return;

      // Flash animation
      for (const idx of toClear) {
        const r = Math.floor(idx / this.size);
        const c = idx % this.size;
        this.cells[r][c].classList.add('clearing');
      }

      await this.sleep(450);

      // Remove cells
      for (const idx of toClear) {
        const r = Math.floor(idx / this.size);
        const c = idx % this.size;
        this.grid[r][c] = null;
        this.cells[r][c].classList.remove('filled', 'clearing');
        this.cells[r][c].style.backgroundColor = '';
      }
    }

    async clearBoard() {
      // Staggered wave clear from top-left to bottom-right
      for (let wave = 0; wave < this.size * 2 - 1; wave++) {
        for (let r = 0; r < this.size; r++) {
          const c = wave - r;
          if (c >= 0 && c < this.size && this.grid[r][c] !== null) {
            this.cells[r][c].classList.add('clearing');
          }
        }
        await this.sleep(35);
      }

      await this.sleep(300);

      for (let r = 0; r < this.size; r++) {
        for (let c = 0; c < this.size; c++) {
          this.grid[r][c] = null;
          this.cells[r][c].classList.remove('filled', 'clearing');
          this.cells[r][c].style.backgroundColor = '';
        }
      }
    }

    sleep(ms) {
      return new Promise(resolve => setTimeout(resolve, ms));
    }
  }

  /* ── Scroll Reveal ─────────────────────────────────────────── */
  function initScrollReveal() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  }

  /* ── Sticky Nav Background ─────────────────────────────────── */
  function initNav() {
    const nav = document.getElementById('nav');
    let ticking = false;

    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          nav.classList.toggle('scrolled', window.scrollY > 20);
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  /* ── Floating Background Shapes ────────────────────────────── */
  function initFloatingShapes() {
    const container = document.getElementById('bgShapes');
    if (!container) return;

    const count = window.innerWidth < 600 ? 6 : 10;

    for (let i = 0; i < count; i++) {
      const shape = document.createElement('div');
      shape.className = 'bg-shape';
      const size = 12 + Math.random() * 20;
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const left = Math.random() * 100;
      const duration = 18 + Math.random() * 22;
      const delay = Math.random() * duration;

      shape.style.cssText = `
        width: ${size}px;
        height: ${size}px;
        left: ${left}%;
        background: ${color};
        animation-duration: ${duration}s;
        animation-delay: -${delay}s;
      `;
      container.appendChild(shape);
    }
  }

  /* ── Smooth Scroll for Anchor Links ────────────────────────── */
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', (e) => {
        const target = document.querySelector(link.getAttribute('href'));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  /* ── Pause Grid When Not Visible ───────────────────────────── */
  function initVisibilityPause(gridAnim) {
    document.addEventListener('visibilitychange', () => {
      gridAnim.paused = document.hidden;
    });

    // Also pause when hero is far off screen
    const heroObserver = new IntersectionObserver(([entry]) => {
      gridAnim.paused = !entry.isIntersecting;
    }, { threshold: 0 });

    const hero = document.getElementById('hero');
    if (hero) heroObserver.observe(hero);
  }

  /* ── Init ──────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', () => {
    initNav();
    initScrollReveal();
    initFloatingShapes();
    initSmoothScroll();

    const gridContainer = document.getElementById('gridBoard');
    if (gridContainer) {
      const gridAnim = new GridAnimation(gridContainer);
      gridAnim.start();
      initVisibilityPause(gridAnim);
    }
  });
})();
