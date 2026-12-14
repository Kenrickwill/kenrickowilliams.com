"use client";

import { useEffect, useRef } from "react";

interface Particle { x: number; y: number; vx: number; vy: number; }

export default function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const ctxEl = canvasEl.getContext("2d");
    if (!ctxEl) return;
    // Typed consts so closures below see the non-null narrowed type
    const canvas: HTMLCanvasElement = canvasEl;
    const ctx: CanvasRenderingContext2D = ctxEl;

    const LINK = 160;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let particles: Particle[] = [];
    let W = 0, H = 0;
    let lastW = 0;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    function setup() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Fill immediately so there's no white flash before the first draw frame
      ctx.fillStyle = "#0b0d0f";
      ctx.fillRect(0, 0, W, H);
      // Fewer particles on mobile to avoid jank
      const density = W < 768 ? 10000 : 6500;
      const max = W < 768 ? 80 : 150;
      const count = Math.min(Math.round((W * H) / density), max);
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
      }));
    }

    function draw() {
      ctx.fillStyle = "#0b0d0f";
      ctx.fillRect(0, 0, W, H);

      if (!reduceMotion) {
        for (const p of particles) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < -10) p.x = W + 10;
          if (p.x > W + 10) p.x = -10;
          if (p.y < -10) p.y = H + 10;
          if (p.y > H + 10) p.y = -10;
        }
      }

      const LINK2 = LINK * LINK;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < LINK2) {
            const d = Math.sqrt(d2);
            ctx.strokeStyle = `rgba(26,122,130,${(1 - d / LINK) * 0.18})`;
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(26,122,130,0.42)";
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    }

    function onResize() {
      const newW = window.innerWidth;
      // Ignore height-only changes (iOS address bar hide/show during scroll)
      if (newW === lastW) return;
      lastW = newW;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(setup, 250);
    }

    lastW = window.innerWidth;
    setup();
    draw();
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: -1,
        pointerEvents: "none",
        width: "100vw",
        height: "100vh",
        background: "#0b0d0f", // prevents white flash before JS initializes
      }}
    />
  );
}
