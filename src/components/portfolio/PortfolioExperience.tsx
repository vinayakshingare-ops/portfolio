"use client";

import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Activity,
  ArrowUpRight,
  Cpu,
  Database,
  ExternalLink,
  Eye,
  Layers,
  RotateCcw,
  Sparkles,
  Terminal,
} from "lucide-react";
import LivingRenaissanceScene from "./LivingRenaissanceScene";
import RealSpaceBackground from "./RealSpaceBackground";
import RetinobolicEyeScene from "./RetinobolicEyeScene";
import SmartLCATerrainMap from "./SmartLCATerrainMap";
import {
  CHAPTERS,
  ECOTECH_PROJECT,
  HEALTHTECH_PROJECTS,
  LEGALTECH_PROJECT,
  PROFILE,
  ProjectItem,
  SKILL_GROUPS,
} from "@/data/portfolioData";

gsap.registerPlugin(ScrollTrigger);

interface PortfolioExperienceProps {
  isEntered: boolean;
  onReplayIntro: () => void;
}

function GitHubIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

function LinkedInIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

function GlassProjectCard({
  project,
  featured = false,
}: {
  project: ProjectItem;
  featured?: boolean;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 50, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const rotY = ((px - 50) / 50) * 3.5;
    const rotX = -((py - 50) / 50) * 3.5;
    el.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-3px)`;
    setSpotlight({ x: px, y: py, active: true });
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (el) {
      el.style.transform =
        "perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)";
    }
    setSpotlight((prev) => ({ ...prev, active: false }));
  };

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`gsap-glass-card group relative overflow-hidden rounded-3xl border border-white/15 bg-black/60 backdrop-blur-md md:bg-black/50 md:backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.65)] transition-all duration-300 ease-out hover:border-cyan-400/45 hover:shadow-[0_28px_80px_rgba(56,189,248,0.16)] ${
        featured ? "p-7 sm:p-9" : "p-6 sm:p-7"
      }`}
    >
      {/* Interactive cursor spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spotlight.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${spotlight.x}% ${spotlight.y}%, rgba(56, 189, 248, 0.16), transparent 70%)`,
        }}
      />

      {/* Top cosmic accent line */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-85"
        style={{
          background: `linear-gradient(90deg, transparent, #38bdf8, #a855f7, transparent)`,
        }}
      />

      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-400/10 px-3.5 py-1 font-mono text-[11px] font-medium tracking-[0.16em] text-cyan-300 uppercase">
          <Sparkles className="h-3 w-3" />
          {project.badge}
        </span>
        <span className="font-mono text-xs text-slate-400">
          /{project.repoName}
        </span>
      </div>

      <h3
        className={`relative mt-4 font-serif font-medium tracking-tight text-white ${
          featured ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"
        }`}
      >
        {project.title}
      </h3>
      <p className="relative mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-[15px]">
        {project.description}
      </p>

      {/* Featured 4-Class Diagnostic Strip for Retinobolic */}
      {featured && (
        <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {["No DR", "Mild NPDR", "Moderate", "Severe / PDR"].map((stage, idx) => (
            <div
              key={stage}
              className="rounded-xl border border-cyan-400/20 bg-cyan-950/35 px-3 py-2 text-center transition-transform duration-200 hover:-translate-y-0.5 hover:border-cyan-400/50"
            >
              <span className="block font-mono text-[10px] text-cyan-400 uppercase">
                Class 0{idx}
              </span>
              <span className="font-grotesk text-xs font-medium text-slate-100">
                {stage}
              </span>
            </div>
          ))}
        </div>
      )}

      <ul className="relative mt-5 space-y-2 text-xs text-slate-300 sm:text-sm">
        {project.highlights.map((item) => (
          <li
            key={item}
            className="flex items-start gap-2.5 transition-transform duration-200 group-hover:translate-x-0.5"
          >
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      {/* Interactive Tech Stack Pills */}
      <div className="relative mt-6 flex flex-wrap gap-1.5">
        {project.stack.map((tech) => (
          <span
            key={tech}
            className="rounded-full border border-white/12 bg-white/[0.06] px-3 py-1 font-grotesk text-[11px] font-medium text-slate-200 transition duration-200 hover:-translate-y-0.5 hover:border-cyan-400/45 hover:bg-cyan-400/15 hover:text-cyan-100"
          >
            {tech}
          </span>
        ))}
      </div>

      {/* Action Links */}
      <div className="relative mt-6 flex flex-wrap items-center gap-3">
        {project.liveUrl && (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-grotesk text-xs font-semibold tracking-wide text-slate-950 shadow-[0_8px_24px_rgba(56,189,248,0.22)] transition duration-200 hover:-translate-y-0.5 hover:bg-cyan-200"
          >
            Live Demo
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        <a
          href={project.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-5 py-2.5 font-grotesk text-xs font-medium tracking-wide text-white transition duration-200 hover:-translate-y-0.5 hover:border-white/45 hover:bg-white/[0.12]"
        >
          <GitHubIcon className="h-3.5 w-3.5" />
          GitHub Repo
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </article>
  );
}

const SKILL_ICONS = [Terminal, Layers, Database, Cpu];

export default function PortfolioExperience({
  isEntered,
  onReplayIntro,
}: PortfolioExperienceProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [activeChapter, setActiveChapter] = useState<string>("identity");
  const [prismProgress, setPrismProgress] = useState<number>(0);

  useEffect(() => {
    if (!isEntered) return;

    const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
    let lenis: Lenis | null = null;
    let rafCallback: ((time: number) => void) | null = null;

    if (!isTouchDevice) {
      lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);

      rafCallback = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(rafCallback);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      CHAPTERS.forEach((ch) => {
        const el = document.getElementById(ch.id);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: "top 45%",
          end: "bottom 45%",
          onEnter: () => setActiveChapter(ch.id),
          onEnterBack: () => setActiveChapter(ch.id),
        });
      });

      ScrollTrigger.create({
        trigger: "#healthtech",
        endTrigger: "#legaltech",
        start: "top bottom",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => {
          setPrismProgress(self.progress);
        },
      });

      gsap.utils.toArray<HTMLElement>(".gsap-glass-card").forEach((card) => {
        gsap.fromTo(
          card,
          { y: 38, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: {
              trigger: card,
              start: "top 86%",
              once: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>(".gsap-headline").forEach((headline) => {
        gsap.fromTo(
          headline,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.95,
            ease: "power3.out",
            scrollTrigger: {
              trigger: headline,
              start: "top 85%",
              once: true,
            },
          }
        );
      });

      gsap.fromTo(
        ".hero-letter",
        { y: 36, opacity: 0, rotateX: -55 },
        {
          y: 0,
          opacity: 1,
          rotateX: 0,
          duration: 0.85,
          stagger: 0.04,
          ease: "back.out(1.6)",
          clearProps: "transform,translate,scale,rotate",
        }
      );
    }, rootRef);

    ScrollTrigger.refresh();

    return () => {
      ctx.revert();
      if (rafCallback) {
        gsap.ticker.remove(rafCallback);
      }
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, [isEntered]);

  const scrollToChapter = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.2 });
    } else {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div
      ref={rootRef}
      className={`relative z-10 min-h-screen bg-[#020308] text-slate-100 transition-opacity duration-1000 ${
        isEntered
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none fixed inset-0 overflow-hidden opacity-0"
      }`}
    >
      {/* Persistent Real 3D Deep Space Starfield Behind All Chapters */}
      {isEntered && <RealSpaceBackground />}

      {/* Top Minimal Sticky Bar */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#020308]/75 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-8">
          <button
            onClick={() => scrollToChapter("identity")}
            className="cursor-pointer text-left font-grotesk text-[11px] font-medium tracking-[0.22em] text-slate-200 uppercase transition hover:text-cyan-300 sm:text-xs"
          >
            {PROFILE.editionTitle}
          </button>

          <nav className="flex items-center gap-2 sm:gap-3">
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 font-grotesk text-xs text-slate-200 transition hover:border-cyan-400/40 hover:text-white sm:inline-flex"
            >
              <GitHubIcon className="h-3.5 w-3.5" />
              GitHub
            </a>
            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 font-grotesk text-xs text-slate-200 transition hover:border-cyan-400/40 hover:text-white sm:inline-flex"
            >
              <LinkedInIcon className="h-3.5 w-3.5" />
              LinkedIn
            </a>
            <button
              onClick={onReplayIntro}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 font-grotesk text-xs text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-100"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">Replay Intro</span>
            </button>
            <button
              onClick={() => scrollToChapter("connect")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-cyan-400/45 bg-cyan-400/15 px-4 py-1.5 font-grotesk text-xs font-medium tracking-wider text-cyan-100 uppercase shadow-[0_0_24px_rgba(34,211,238,0.22)] transition hover:bg-cyan-400/25"
            >
              Connect
            </button>
          </nav>
        </div>
      </header>

      {/* Persistent Left-Side Chapter Index (Desktop) */}
      <aside
        aria-label="Chapter Navigation"
        className="fixed left-5 top-1/2 z-40 hidden -translate-y-1/2 md:flex flex-col gap-3"
      >
        {CHAPTERS.map((ch) => {
          const isActive = activeChapter === ch.id;
          return (
            <button
              key={ch.id}
              onClick={() => scrollToChapter(ch.id)}
              className="group flex cursor-pointer items-center gap-3 text-left"
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full border font-serif text-xs transition-all duration-300 ${
                  isActive
                    ? "border-cyan-300/70 bg-cyan-400/20 text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.35)]"
                    : "border-white/15 bg-black/55 text-slate-400 backdrop-blur-md group-hover:border-white/40 group-hover:text-white"
                }`}
              >
                {ch.roman}
              </span>
              <span
                className={`font-grotesk text-[11px] tracking-[0.2em] uppercase transition-all duration-300 ${
                  isActive
                    ? "translate-x-0 text-cyan-200 opacity-100"
                    : "-translate-x-1 text-slate-400 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                }`}
              >
                {ch.label}
              </span>
            </button>
          );
        })}
      </aside>

      {/* Mobile Floating Bottom Pill Chapter Bar */}
      <nav
        aria-label="Mobile Chapter Navigation"
        className="fixed inset-x-4 bottom-4 z-40 flex justify-center md:hidden"
      >
        <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/75 p-1.5 backdrop-blur-md shadow-[0_12px_40px_rgba(0,0,0,0.75)]">
          {CHAPTERS.map((ch) => {
            const isActive = activeChapter === ch.id;
            return (
              <button
                key={ch.id}
                onClick={() => scrollToChapter(ch.id)}
                className={`cursor-pointer rounded-full px-3 py-1.5 font-serif text-xs transition ${
                  isActive
                    ? "bg-cyan-400/25 text-cyan-100"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {ch.roman}
              </button>
            );
          })}
        </div>
      </nav>

      {/* CHAPTER I: IDENTITY */}
      <section
        id="identity"
        className="relative z-10 flex min-h-screen items-center overflow-hidden pt-24 pb-20"
      >
        <LivingRenaissanceScene
          imageSrc="/assets/scene-space-identity.png"
          alt="Chapter I Identity Cosmic Particle Character"
          focalSide="right"
          accentGlow="rgba(56, 189, 248, 0.14)"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:pl-44 md:pr-12 lg:pl-48">
          <div className="max-w-4xl">
            <p className="font-mono text-xs tracking-[0.3em] text-cyan-300/90 uppercase">
              Chapter I — Identity
            </p>
            <h1
              className="mt-4 font-display text-4xl leading-[0.92] font-extrabold tracking-tight drop-shadow-[0_12px_40px_rgba(56,189,248,0.28)] sm:text-6xl lg:text-[5.2rem] xl:text-[5.8rem]"
              aria-label="Vinayak Shingare"
            >
              <span className="block whitespace-nowrap">
                {"Vinayak".split("").map((char, idx) => (
                  <span
                    key={`fn-${idx}`}
                    style={{ animationDelay: `${-idx * 0.35}s` }}
                    className="hero-letter hero-shimmer-text inline-block cursor-default transition-transform duration-200 hover:-translate-y-2 hover:scale-110"
                  >
                    {char}
                  </span>
                ))}
              </span>
              <span className="mt-1 block whitespace-nowrap">
                {"Shingare".split("").map((char, idx) => (
                  <span
                    key={`ln-${idx}`}
                    style={{ animationDelay: `${-(idx + 4) * 0.35}s` }}
                    className="hero-letter hero-shimmer-text inline-block cursor-default transition-transform duration-200 hover:-translate-y-2 hover:scale-110"
                  >
                    {char}
                  </span>
                ))}
              </span>
            </h1>
            <p className="mt-6 max-w-xl font-grotesk text-base leading-relaxed text-slate-200 sm:text-lg">
              {PROFILE.roleLine}
            </p>

            <div className="gsap-glass-card mt-8 max-w-lg rounded-3xl border border-white/15 bg-black/50 p-6 backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
              <p className="text-sm leading-relaxed text-slate-200">
                Focused on building intelligent systems across{" "}
                <span className="text-cyan-300">HealthTech</span>,{" "}
                <span className="text-emerald-300">EcoTech</span>,{" "}
                <span className="text-violet-300">LegalTech</span>, and workflow
                automation. Open to software &amp; AI engineering internships.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => scrollToChapter("healthtech")}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 font-grotesk text-xs font-semibold tracking-wider text-slate-950 uppercase transition hover:-translate-y-0.5 hover:bg-cyan-200"
                >
                  Explore Chapters
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono text-[11px] tracking-widest text-slate-400 uppercase">
                  Scroll to Navigate
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER II: HEALTHTECH & MEDICAL AI (Photorealistic 3D Anatomical Eye + Retinobolic) */}
      <section
        id="healthtech"
        className="relative z-10 flex min-h-screen items-center overflow-hidden py-24"
      >
        {/* Subtle cosmic clinical aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(56,189,248,0.12),rgba(168,85,247,0.06)_40%,transparent_70%)]"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:pl-44 md:pr-12 lg:pl-48">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left: Photorealistic 3D Anatomical Eyeball */}
            <div className="flex min-w-0 w-full flex-col items-center lg:col-span-5">
              <div className="w-full text-center lg:text-left">
                <p className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.28em] text-cyan-300/90 uppercase">
                  <Eye className="h-3.5 w-3.5" />
                  Chapter II — Medical AI Spotlight
                </p>
                <h2 className="gsap-headline mt-3 font-serif text-5xl leading-[0.95] font-medium tracking-tight text-white drop-shadow-[0_10px_40px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-[3.8rem] xl:text-[4.6rem]">
                  Retinobolic
                </h2>
                <p className="mx-auto mt-4 max-w-md font-grotesk text-base leading-relaxed text-slate-300 sm:text-lg lg:mx-0">
                  AI-powered 4-class Diabetic Retinopathy screening with
                  real-time Grad-CAM clinical explainability.
                </p>
              </div>

              <div className="mt-6 w-full">
                <RetinobolicEyeScene />
              </div>
            </div>

            {/* Right: Highlighted Retinobolic Flagship Card */}
            <div className="min-w-0 w-full lg:col-span-7">
              <div className="mb-3 flex items-center gap-2 font-mono text-xs font-medium text-cyan-300">
                <Activity className="h-4 w-4 animate-pulse" />
                <span>Featured Healthcare AI System — Live on Vercel</span>
              </div>
              {HEALTHTECH_PROJECTS.map((proj) => (
                <GlassProjectCard key={proj.id} project={proj} featured />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER III: ECOTECH & CROSS-PLATFORM MOBILE + 3D PRISM */}
      <section
        id="ecotech"
        className="relative z-10 flex min-h-screen items-center overflow-hidden py-24"
      >
        <LivingRenaissanceScene
          imageSrc="/assets/scene-space-ecotech.png"
          alt="Chapter III EcoTech Cosmic Particle Character"
          focalSide="center"
          accentGlow="rgba(168, 85, 247, 0.15)"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:pl-44 md:pr-12 lg:pl-48">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="min-w-0 w-full lg:col-span-5">
              <p className="font-mono text-xs tracking-[0.3em] text-violet-300/90 uppercase">
                Chapter III — EcoTech &amp; Cross-Platform Mobile
              </p>
              <h2 className="gsap-headline mt-3 font-serif text-5xl leading-[0.95] font-medium tracking-tight text-white drop-shadow-[0_10px_40px_rgba(0,0,0,0.85)] sm:text-6xl lg:text-[4.4rem] xl:text-[5.2rem]">
                SmartLCA
              </h2>
              <p className="mt-5 max-w-md font-grotesk text-base leading-relaxed text-slate-200 sm:text-lg">
                Satellite environmental intelligence, AI waste scanning, and
                circular economy rewards.
              </p>

              {/* Central Scroll-Driven & Interactive 3D SmartLCA Terrain Map */}
              <div className="mt-6 rounded-3xl border border-emerald-400/20 bg-black/45 p-4 backdrop-blur-md shadow-[0_20px_50px_rgba(16,185,129,0.12)]">
                <SmartLCATerrainMap scrollProgress={prismProgress} />
                <p className="mt-2 text-center font-mono text-[10px] tracking-[0.2em] text-cyan-200/80 uppercase">
                  3D Satellite NDVI &amp; Mining Map — Drag or Scroll
                </p>
              </div>
            </div>

            <div className="min-w-0 w-full lg:col-span-7">
              <GlassProjectCard project={ECOTECH_PROJECT} />
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER IV: LEGALTECH & FULL-STACK SYSTEMS */}
      <section
        id="legaltech"
        className="relative z-10 flex min-h-screen items-center overflow-hidden py-24"
      >
        <LivingRenaissanceScene
          imageSrc="/assets/scene-space-legaltech.png"
          alt="Chapter IV LegalTech Cosmic Particle Character"
          focalSide="right"
          accentGlow="rgba(192, 132, 252, 0.16)"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:pl-44 md:pr-12 lg:pl-48">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-[0.3em] text-violet-300/90 uppercase">
              Chapter IV — LegalTech &amp; Full-Stack Systems
            </p>
            <h2 className="gsap-headline mt-3 font-serif text-5xl leading-[0.95] font-medium tracking-tight text-white drop-shadow-[0_10px_40px_rgba(0,0,0,0.85)] sm:text-7xl lg:text-[6.2rem]">
              ContractAI
            </h2>
            <p className="mt-5 max-w-xl font-grotesk text-base leading-relaxed text-slate-200 sm:text-lg">
              AI-driven legal intelligence and full-stack risk analysis for
              students &amp; young professionals.
            </p>

            <div className="mt-8">
              <GlassProjectCard project={LEGALTECH_PROJECT} />
            </div>
          </div>
        </div>
      </section>

      {/* CHAPTER V: TECHNICAL STACK & ENGINEERING ECOSYSTEM */}
      <section
        id="stack"
        className="relative z-10 flex min-h-screen items-center overflow-hidden py-28"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 45%, rgba(56,189,248,0.14), rgba(168,85,247,0.08) 40%, transparent 65%), linear-gradient(to right, rgba(56,189,248,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(168,85,247,0.08) 1px, transparent 1px)",
            backgroundSize: "100% 100%, 84px 84px, 84px 84px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-400/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[760px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-violet-400/10"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:pl-44 md:pr-12 lg:pl-48">
          <p className="font-mono text-xs tracking-[0.3em] text-cyan-300/90 uppercase">
            Chapter V — Engineering Ecosystem
          </p>
          <h2 className="gsap-headline mt-3 font-serif text-5xl leading-[0.95] font-medium tracking-tight text-white sm:text-7xl">
            Technical Stack
          </h2>
          <p className="mt-4 max-w-2xl font-grotesk text-base text-slate-300 sm:text-lg">
            End-to-end systems engineering across typed web apps, relational
            databases, deep learning, and cross-platform mobile.
          </p>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {SKILL_GROUPS.map((group, idx) => {
              const Icon = SKILL_ICONS[idx % SKILL_ICONS.length];
              return (
                <div
                  key={group.category}
                  className="gsap-glass-card rounded-3xl border border-white/15 bg-black/50 p-6 sm:p-7 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-cyan-300/40"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-serif text-2xl font-medium text-white">
                          {group.category}
                        </h3>
                        <p className="font-grotesk text-xs text-slate-400">
                          {group.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-cyan-300/60">
                      {group.roman}
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {group.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 font-grotesk text-xs font-medium text-slate-100 transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/40 hover:bg-cyan-400/15"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CHAPTER VI: CONNECT */}
      <section
        id="connect"
        className="relative z-10 flex min-h-screen items-center overflow-hidden py-28 pb-32"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(56,189,248,0.14),rgba(168,85,247,0.08)_38%,transparent_72%)]"
        />

        <div className="relative z-10 mx-auto w-full max-w-5xl px-6 text-center md:pl-24">
          <p className="font-mono text-xs tracking-[0.3em] text-cyan-300/90 uppercase">
            Chapter VI — Connect
          </p>
          <h2 className="gsap-headline mt-4 font-serif text-5xl leading-[0.95] font-medium tracking-tight text-white sm:text-7xl lg:text-[6.5rem]">
            Enter the Next Chapter
          </h2>
          <p className="mx-auto mt-6 max-w-xl font-grotesk text-base leading-relaxed text-slate-300 sm:text-lg">
            Based in {PROFILE.location} — Open to internships, hackathons, and
            AI/Full-Stack collaborations.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/[0.06] px-6 py-3.5 font-grotesk text-sm font-medium text-white backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-white/50 hover:bg-white/[0.14]"
            >
              <GitHubIcon className="h-4 w-4" />
              GitHub (vinayakshingare-ops)
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>

            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2.5 rounded-full border border-sky-400/35 bg-sky-400/10 px-6 py-3.5 font-grotesk text-sm font-medium text-sky-100 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-sky-300/70 hover:bg-sky-400/20"
            >
              <LinkedInIcon className="h-4 w-4" />
              LinkedIn
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>

            <a
              href={PROFILE.flagshipApp}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2.5 rounded-full border border-cyan-400/50 bg-cyan-400/20 px-6 py-3.5 font-grotesk text-sm font-semibold text-cyan-100 shadow-[0_0_32px_rgba(34,211,238,0.25)] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-cyan-400/30"
            >
              <Sparkles className="h-4 w-4" />
              Retinobolic Live Demo
              <ExternalLink className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>

          <footer className="mt-20 border-t border-white/10 pt-8 font-mono text-xs tracking-[0.2em] text-slate-500 uppercase">
            {PROFILE.editionTitle}
          </footer>
        </div>
      </section>
    </div>
  );
}
