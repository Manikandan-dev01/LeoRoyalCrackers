import React, { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
  shape: "circle" | "spark" | "star";
  gravity: number;
}

interface Ring {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

interface Rocket {
  x: number;
  y: number;
  vy: number;
  targetY: number;
  color: string;
  trail: { x: number; y: number }[];
}

interface AmbientSparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  phase: number;
  speed: number;
  baseAlpha: number;
}

// Soft, light-festive cracker colors suited for white/cream backgrounds
const LIGHT_CRACKER_COLORS = [
  "#f59e0b", // warm gold
  "#f97316", // festive orange
  "#fb7185", // soft coral rose
  "#ec4899", // light magenta pink
  "#a855f7", // soft violet
  "#3b82f6", // sky blue
  "#10b981", // fresh mint green
  "#eab308", // golden yellow
  "#f43f5e", // rose red
];

const pickColor = () =>
  LIGHT_CRACKER_COLORS[Math.floor(Math.random() * LIGHT_CRACKER_COLORS.length)];

const LightCrackersBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = parent ? parent.clientWidth : window.innerWidth;
    let height = parent ? parent.clientHeight : window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      if (width === 0 || height === 0) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);
    let ro: ResizeObserver | null = null;
    if (parent && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(resize);
      ro.observe(parent);
    }

    const particles: Particle[] = [];
    const rings: Ring[] = [];
    const rockets: Rocket[] = [];
    const ambient: AmbientSparkle[] = [];

    // Gentle floating sparkles inside the carousel background container
    const ambientCount = 18;
    for (let i = 0; i < ambientCount; i++) {
      ambient.push({
        x: Math.random() * Math.max(width, 1),
        y: Math.random() * Math.max(height, 1),
        vx: (Math.random() - 0.5) * 0.16,
        vy: -0.1 - Math.random() * 0.16,
        size: 2.2 + Math.random() * 2.2,
        color: pickColor(),
        phase: Math.random() * Math.PI * 2,
        speed: 0.02 + Math.random() * 0.025,
        baseAlpha: 0.35 + Math.random() * 0.25,
      });
    }

    const drawStar = (x: number, y: number, r: number, color: string, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      ctx.translate(x, y);
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(angle) * r * 1.9, Math.sin(angle) * r * 1.9);
        ctx.lineTo(
          Math.cos(angle + Math.PI / 4) * r * 0.42,
          Math.sin(angle + Math.PI / 4) * r * 0.42
        );
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const createBurst = (x: number, y: number, primaryColor?: string) => {
      const colorA = primaryColor || pickColor();
      const colorB = pickColor();
      const count = 16 + Math.floor(Math.random() * 8);
      const isRingBurst = Math.random() < 0.35;

      rings.push({
        x,
        y,
        radius: 5,
        maxRadius: 44 + Math.random() * 24,
        alpha: 0.38,
        color: colorA,
      });

      for (let i = 0; i < count; i++) {
        const angle = isRingBurst
          ? (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.06
          : Math.random() * Math.PI * 2;
        const speed = isRingBurst
          ? 1.6 + Math.random() * 0.8
          : 0.9 + Math.random() * 2.2;

        const r = Math.random();
        const shape: Particle["shape"] =
          r < 0.5 ? "spark" : r < 0.8 ? "circle" : "star";

        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.68 + Math.random() * 0.16,
          decay: 0.01 + Math.random() * 0.008,
          size: shape === "star" ? 2.6 + Math.random() * 1.6 : 2.0 + Math.random() * 1.8,
          color: i % 3 === 0 ? colorB : colorA,
          shape,
          gravity: 0.025 + Math.random() * 0.015,
        });
      }

      particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        alpha: 0.25,
        decay: 0.036,
        size: 16 + Math.random() * 8,
        color: colorA,
        shape: "circle",
        gravity: 0,
      });
    };

    const pickBurstX = () => {
      // Favor left/right/top/bottom padding around the carousel image
      const zone = Math.random();
      if (zone < 0.4) return width * (0.02 + Math.random() * 0.08);
      if (zone < 0.8) return width * (0.9 + Math.random() * 0.08);
      return width * (0.12 + Math.random() * 0.76);
    };

    const launchRocket = () => {
      const x = pickBurstX();
      const targetY = height * (0.12 + Math.random() * 0.58);
      rockets.push({
        x,
        y: height + 8,
        vy: -(5.2 + Math.random() * 2.2),
        targetY,
        color: pickColor(),
        trail: [],
      });
    };

    // Two gentle initial bursts on the left and right edges of the carousel section
    createBurst(width * 0.04, height * 0.28);
    createBurst(width * 0.96, height * 0.34);

    let rafId = 0;
    let lastLaunchTime = performance.now();
    let nextLaunchDelay = 1600;

    const animate = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      if (now - lastLaunchTime > nextLaunchDelay) {
        if (Math.random() < 0.4) {
          launchRocket();
        } else {
          createBurst(pickBurstX(), height * (0.1 + Math.random() * 0.76));
        }
        lastLaunchTime = now;
        nextLaunchDelay = 1800 + Math.random() * 1300;
      }

      for (const s of ambient) {
        s.x += s.vx;
        s.y += s.vy;
        s.phase += s.speed;

        if (s.y < -16) {
          s.y = height + 10;
          s.x = Math.random() * width;
        }
        if (s.x < -16) s.x = width + 10;
        if (s.x > width + 16) s.x = -10;

        const twinkle = 0.5 + 0.5 * Math.sin(s.phase);
        drawStar(s.x, s.y, s.size, s.color, s.baseAlpha * twinkle);
      }

      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.radius += (ring.maxRadius - ring.radius) * 0.08 + 1.0;
        ring.alpha -= 0.02;

        if (ring.alpha <= 0.01 || ring.radius >= ring.maxRadius) {
          rings.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, ring.alpha);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 10) r.trail.shift();

        r.y += r.vy;
        r.vy *= 0.99;

        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          const ratio = (t + 1) / r.trail.length;
          ctx.save();
          ctx.globalAlpha = ratio * 0.45;
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ratio * 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (r.y <= r.targetY || r.vy >= -0.8) {
          createBurst(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.972;
        p.vy = p.vy * 0.972 + p.gravity;
        p.alpha -= p.decay;

        if (p.alpha <= 0.01) {
          particles.splice(i, 1);
          continue;
        }

        if (p.shape === "star") {
          drawStar(p.x, p.y, p.size, p.color, p.alpha);
        } else if (p.shape === "spark" && p.gravity > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.4, p.size * 0.75);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 4, p.y - p.vy * 4);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      if (ro) ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
};

export default LightCrackersBackground;
