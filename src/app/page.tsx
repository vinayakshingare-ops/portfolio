"use client";

import { useCallback, useState } from "react";
import SpaceParticleIntro from "@/components/SpaceParticleIntro";
import PortfolioExperience from "@/components/portfolio/PortfolioExperience";

export default function Home() {
  const [isEntered, setIsEntered] = useState(false);
  const [introKey, setIntroKey] = useState(0);

  const handleIntroComplete = useCallback(() => {
    setIsEntered(true);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  const handleReplay = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    setIsEntered(false);
    setIntroKey((k) => k + 1);
  }, []);

  return (
    <main className="relative min-h-screen w-full bg-[#020308] text-slate-100">
      {/* Phase 1: Existing NAYAK Space Particle Portrait Intro */}
      <SpaceParticleIntro
        key={introKey}
        onComplete={handleIntroComplete}
        isEntered={isEntered}
      />

      {/* Phase 2: The Renaissance Edition — 6-Chapter 3D Scrollytelling Portfolio */}
      <PortfolioExperience isEntered={isEntered} onReplayIntro={handleReplay} />
    </main>
  );
}
