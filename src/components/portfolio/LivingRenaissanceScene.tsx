"use client";

import { useEffect, useRef } from "react";

interface LivingRenaissanceSceneProps {
  imageSrc: string;
  alt: string;
  focalSide?: "left" | "right" | "center";
  accentGlow?: string;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

export default function LivingRenaissanceScene({
  imageSrc,
  alt,
  focalSide = "right",
  accentGlow = "rgba(56, 189, 248, 0.14)",
}: LivingRenaissanceSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgLayerRef = useRef<HTMLDivElement>(null);
  const dustCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const imgLayer = imgLayerRef.current;
    const canvas = dustCanvasRef.current;
    if (!container || !imgLayer || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isMobile =
      window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches;

    let isVisible = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { rootMargin: "150px" }
    );
    observer.observe(container);

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (isMobile) return;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    if (!isMobile) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
    }

    const resize = () => {
      canvas.width = container.clientWidth || window.innerWidth;
      canvas.height = container.clientHeight || window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // Floating cyan & violet stardust motes (scaled for mobile 60fps)
    const moteCount = isMobile ? 16 : 42;
    const motes: DustMote[] = Array.from({ length: moteCount }, () => ({
      x: Math.random() * (canvas.width || 1280),
      y: Math.random() * (canvas.height || 800),
      r: 0.9 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.15 - Math.random() * 0.35,
      alpha: 0.2 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!isVisible) return;

      const t = (now - startTime) * 0.001;

      if (!isMobile) {
        currentX += (targetX - currentX) * 0.045;
        currentY += (targetY - currentY) * 0.045;

        const breathScale = 1.055 + Math.sin(t * 0.55) * 0.012;
        const tx = -currentX * 16;
        const ty = -currentY * 10;
        const rotY = currentX * 1.8;
        const rotX = -currentY * 1.4;

        imgLayer.style.transform = `perspective(1200px) translate3d(${tx}px, ${ty}px, 0) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(${breathScale})`;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const m of motes) {
        m.x += m.vx + Math.sin(t * 0.8 + m.phase) * 0.18;
        m.y += m.vy;

        if (m.y < -10) {
          m.y = canvas.height + 10;
          m.x = Math.random() * canvas.width;
        }
        if (m.x < -10) m.x = canvas.width + 10;
        if (m.x > canvas.width + 10) m.x = -10;

        const twinkle = 0.55 + 0.45 * Math.sin(t * 1.8 + m.phase);
        const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.2);
        const isViolet = m.phase > Math.PI;
        const rgb = isViolet ? "192, 132, 252" : "56, 189, 248";
        grad.addColorStop(0, `rgba(${rgb}, ${m.alpha * twinkle})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      if (!isMobile) {
        window.removeEventListener("pointermove", handlePointerMove);
      }
      window.removeEventListener("resize", resize);
    };
  }, []);

  const sideGradient =
    focalSide === "right"
      ? "bg-gradient-to-r from-[#020308]/90 via-[#020308]/45 to-transparent"
      : focalSide === "left"
        ? "bg-gradient-to-l from-[#020308]/90 via-[#020308]/45 to-transparent"
        : "bg-gradient-to-b from-[#020308]/75 via-[#020308]/35 to-[#020308]/88";

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden bg-transparent"
    >
      {/* 2.5D Living Space Character Layer */}
      <div
        ref={imgLayerRef}
        className="absolute inset-[-3%] will-change-transform"
        style={{ transformOrigin: "center center" }}
      >
        <img
          src={imageSrc}
          alt={alt}
          className="h-full w-full object-cover object-center opacity-75 mix-blend-screen"
          loading="lazy"
        />
      </div>

      {/* Atmospheric Radial Vignette + Directional Contrast Scrim for Crisp White Typography */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${accentGlow} 0%, rgba(2,3,8,0.45) 60%, rgba(2,3,8,0.88) 100%)`,
        }}
      />
      <div className={`absolute inset-0 ${sideGradient}`} />
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#020308]/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#020308]/85 to-transparent" />

      {/* Floating Cyan & Violet Stardust Motes */}
      <canvas
        ref={dustCanvasRef}
        className="absolute inset-0 h-full w-full mix-blend-screen"
      />
    </div>
  );
}
